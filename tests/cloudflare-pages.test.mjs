import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access, mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { buildMarkdown } from '../scripts/agent-markdown.mjs';
import { createWorker, prefersMarkdown } from '../deploy/pages-worker.mjs';
import { buildPages, validatePagesEnvironment } from '../scripts/cloudflare-pages.mjs';

test('Pages 内容协商与 VPS 的显式 Accept 权重约定一致', () => {
  for (const [accept, expected] of [
    ['', false], ['*/*', false], ['text/html', false], ['text/markdown', true],
    ['TEXT/MARKDOWN', true], ['text/markdown;q=0', false], ['text/markdown;q=0.0', false],
    ['text/html;q=1, text/markdown;q=0.5', false],
    ['text/html;q=0.5, text/markdown;q=0.6', true],
    ['text/html;q=0.51, text/markdown;q=0.501', false],
    ['text/html;q=0.501, text/markdown;q=0.51', true],
    ['text/html;q=0.001, text/markdown;q=0.001', true],
    ['text/markdown;q=1.001', false], ['text/markdown;q=0.0001', false],
  ]) assert.equal(prefersMarkdown(accept), expected, accept);
});

test('Pages 旧文章地址返回 301 并保留查询参数', async () => {
  const worker = createWorker([{ path: '/blog/article/hello-world/', markdown: '# Old' }, { path: '/post/hello-world/', markdown: '# New' }], 'https://belaroprecision.com');
  for (const accept of ['text/html', 'text/markdown']) {
    const response = await worker.fetch(new Request('https://belaroprecision.com/blog/article/hello-world/?source=test', { headers: { Accept: accept } }), {});
    assert.equal(response.status, 301);
    assert.equal(response.headers.get('location'), '/post/hello-world/?source=test');
  }
});

test('Pages 中文文章及分类的编码路径、别名与 HEAD 正常匹配', async () => {
  const site = 'https://belaroprecision.com';
  const pages = ['/zh-cn/post/三轴与五轴加工对比/', '/zh-cn/category/工程技术/'].map(path => ({
    path: new URL(path, site).pathname, markdown: '# 中文内容',
  }));
  const worker = createWorker(pages, site);
  const calls = [];
  const env = { ASSETS: { fetch: async request => {
    calls.push(request);
    const known = pages.some(page => page.path === new URL(request.url).pathname);
    return new Response(request.method === 'HEAD' ? null : known ? '<main>中文内容</main>' : '404', { status: known ? 200 : 404 });
  } } };
  for (const page of pages) {
    const variants = [page.path, decodeURIComponent(page.path), page.path.replace(/%[0-9A-F]{2}/g, value => value.toLowerCase())];
    for (const variant of variants) {
      for (const path of [variant, `${variant}index.html`, variant.slice(0, -1)]) {
        for (const method of ['GET', 'HEAD']) for (const accept of ['text/html', 'text/markdown']) {
          const before = calls.length;
          const result = await worker.fetch(new Request(`${site}${path}?source=test`, { method, headers: { Accept: accept } }), env);
          const redirect = !path.endsWith('/') && !path.endsWith('/index.html') && accept === 'text/html';
          assert.equal(result.status, redirect ? 301 : 200, `${path} ${method} ${accept}`);
          if (redirect) assert.equal(result.headers.get('location'), `${page.path}?source=test`);
          else {
            assert.match(result.headers.get('content-type'), accept === 'text/html' ? /^text\/html/ : /^text\/markdown/);
            assert.equal(await result.text(), method === 'HEAD' ? '' : accept === 'text/html' ? '<main>中文内容</main>' : '# 中文内容');
          }
          assert.equal(calls.length - before, !redirect && accept === 'text/html' ? 1 : 0);
          if (calls.length > before) {
            assert.equal(new URL(calls.at(-1).url).pathname, page.path, '读取静态文件必须保留编码路径');
            assert.equal(calls.at(-1).method, method);
          }
        }
      }
    }
    assert.equal((await worker.fetch(new Request(`${site}${page.path.replaceAll('%', '%25')}`), env)).status, 404, '不进行二次解码');
  }
  for (const path of ['/zh-cn/post/%ZZ/', '/zh-cn/post/%E4/']) {
    assert.equal((await worker.fetch(new Request(`${site}${path}`), env)).status, 400);
  }
  assert.equal((await worker.fetch(new Request(`${site}/zh-cn/post/不存在/`), env)).status, 404);
  const alias = `/zh-cn/post/${encodeURIComponent('旧中文地址')}/`;
  const redirected = createWorker(pages, site, [{ alias, target: pages[0].path }]);
  const response = await redirected.fetch(new Request(`${site}${alias}?source=test`), {});
  assert.equal(response.status, 301);
  assert.equal(response.headers.get('location'), `${pages[0].path}?source=test`);
});

test('Pages 中文技术旧地址 GET 和 HEAD 均 301，保留参数且先于内容协商', async () => {
  const old = '/zh-cn/post/translation-51-zh-cn/';
  const target = '/zh-cn/post/cnc-guide/';
  const aliases = [old, old.slice(0, -1), `${old}index.html`];
  const worker = createWorker([{ path: target, markdown: '# 指南' }], 'https://belaroprecision.com', aliases.map(alias => ({ alias, target })));
  for (const path of aliases) for (const method of ['GET', 'HEAD']) for (const accept of ['text/html', 'text/markdown']) {
    const response = await worker.fetch(new Request(`https://belaroprecision.com${path}?source=test`, { method, headers: { Accept: accept } }), {});
    assert.equal(response.status, 301);
    assert.equal(response.headers.get('location'), `${target}?source=test`);
    assert.equal(await response.text(), '');
  }
  const response = await worker.fetch(new Request(`https://belaroprecision.com${target}`, { headers: { Accept: 'text/markdown' } }), {});
  assert.equal(response.status, 200);
  assert.equal(await response.text(), '# 指南');
});

test('Pages 构建保留技术 slug 重定向，排除 noindex 的 Markdown 读取', async () => {
  const temporary = await mkdtemp(join(tmpdir(), 'belaro-pages-slug-'));
  const cwd = process.cwd();
  const dir = pathToFileURL(`${join(temporary, 'dist-pages')}/`);
  const site = 'https://belaroprecision.com';
  const old = '/zh-cn/post/translation-51-zh-cn/';
  const target = `/zh-cn/post/${encodeURIComponent('三轴与五轴加工对比')}/`;
  const category = `/zh-cn/category/${encodeURIComponent('工程技术')}/`;
  try {
    process.chdir(temporary);
    for (const path of [old, target, category, '/zh-cn/blog/']) await mkdir(new URL(`.${path}`, dir), { recursive: true });
    await writeFile(new URL(`.${old}index.html`, dir), `<meta name="robots" content="noindex, follow"><meta name="belaro-redirect" content="${target}">`);
    await writeFile(new URL(`.${target}index.html`, dir), '<main><h1>指南</h1><p>加工正文</p></main>');
    await writeFile(new URL(`.${category}index.html`, dir), '<main><h1>工程技术</h1><p>分类正文</p></main>');
    await writeFile(new URL('./zh-cn/blog/index.html', dir), '<meta name="robots" content="noindex, follow"><main>暂无文章</main>');
    await writeFile(new URL('404.html', dir), '<main>404</main>');
    await writeFile(new URL('package.json', dir), '{"type":"module"}');
    const pages = [old, target, category, '/zh-cn/blog/'].map(pathname => ({ pathname }));
    await buildMarkdown(pages, dir, site);
    await buildPages(pages, dir, site);
    const worker = (await import(new URL('_worker.js', dir))).default;
    const response = await worker.fetch(new Request(`${site}${old}?x=1`), {});
    assert.equal(response.status, 301);
    assert.equal(response.headers.get('location'), `${target}?x=1`);
    assert.equal((await worker.fetch(new Request(`${site}${target}`, { headers: { Accept: 'text/markdown' } }), {})).status, 200);
    const env = { ASSETS: { fetch: async request => {
      try {
        const html = await readFile(new URL(`.${new URL(request.url).pathname}index.html`, dir), 'utf8');
        return new Response(request.method === 'HEAD' ? null : html);
      } catch { return new Response(null, { status: 404 }); }
    } } };
    for (const path of [target, category]) for (const method of ['GET', 'HEAD']) {
      const html = await worker.fetch(new Request(`${site}${path}`, { method }), env);
      assert.equal(html.status, 200);
      assert.match(html.headers.get('content-type'), /^text\/html/);
      assert.equal((await html.text()).length > 0, method === 'GET');
      const markdown = await worker.fetch(new Request(`${site}${path}`, { method, headers: { Accept: 'text/markdown' } }), {});
      assert.equal(markdown.status, 200);
      const body = await markdown.text();
      if (method === 'HEAD') assert.equal(body, '');
      else assert.ok(body.startsWith(`Source: ${site}${path}`));
    }
    const empty = await worker.fetch(new Request(`${site}/zh-cn/blog/`, { headers: { Accept: 'text/markdown' } }), { ASSETS: { fetch: async () => new Response('暂无文章') } });
    assert.equal(empty.status, 200);
    assert.equal(empty.headers.get('x-robots-tag'), 'noindex');
    assert.match(empty.headers.get('content-type'), /text\/html/);
    await assert.rejects(access(new URL('_agent-markdown/', dir)));
  } finally {
    process.chdir(cwd);
    await rm(temporary, { recursive: true, force: true });
  }
});

test('Pages Worker 的别名、HEAD、缓存、内部路径与异常处理', async () => {
  const worker = createWorker([{ path: '/', markdown: '# Home' }, { path: '/about/', markdown: '# About' }], 'https://belaroprecision.com');
  const calls = [];
  const env = { ASSETS: { fetch: async request => {
    calls.push(request);
    return new Response(request.method === 'HEAD' ? null : '<!doctype html><title>About</title>');
  } } };
  const send = (path, options = {}) => worker.fetch(new Request(`https://edge.example${path}`, options), env);
  for (const path of ['/', '/index.html', '/about', '/about/', '/about/index.html', '/about/?x=1']) {
    const result = await send(path, { headers: { Accept: 'text/markdown' } });
    assert.equal(result.status, 200);
    assert.match(result.headers.get('content-type'), /^text\/markdown/);
    assert.equal(result.headers.get('cache-control'), 'no-store');
    assert.equal(result.headers.get('vary'), 'Accept');
    assert.equal(result.headers.get('x-robots-tag'), 'noindex');
    assert.match(result.headers.get('content-signal'), /ai-train=yes/);
    assert.match(result.headers.get('link'), /sitemap.xml/);
    assert.match(await result.text(), /^# /);
  }
  assert.equal(calls.length, 0);
  const redirect = await send('/about?x=1');
  assert.equal(redirect.status, 301);
  assert.equal(redirect.headers.get('location'), '/about/?x=1');
  for (const path of ['/about/', '/about/index.html']) {
    const result = await send(path, { headers: { Range: 'bytes=0-1', 'If-None-Match': '*' } });
    assert.equal(result.status, 200);
    assert.match(await result.text(), /doctype html/);
    assert.equal(new URL(calls.at(-1).url).pathname, '/about/');
    assert.equal(calls.at(-1).headers.get('range'), null);
    assert.equal(calls.at(-1).headers.get('if-none-match'), null);
  }
  for (const accept of ['text/html', 'text/markdown']) {
    const result = await send('/about/', { method: 'HEAD', headers: { Accept: accept } });
    assert.equal(result.status, 200);
    assert.equal(await result.text(), '');
  }
  const before = calls.length;
  for (const path of ['/missing/', '/_agent-markdown/0.md', '/%5fagent-markdown/agent-markdown.conf', '/_worker.js', '/_routes.json']) {
    assert.equal((await send(path)).status, 404, path);
  }
  assert.equal(calls.length, before + 5);
  assert.deepEqual(calls.slice(before).map(request => new URL(request.url).pathname), ['/404.html', '/404.html', '/404.html', '/404.html', '/404.html']);
  assert.equal((await send('/%zz')).status, 400);
  const post = await send('/', { method: 'POST' });
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('allow'), 'GET, HEAD');
  const prod = await worker.fetch(new Request('https://belaroprecision.com/'), env);
  assert.equal(prod.headers.get('x-robots-tag'), null);
  const unavailable = await worker.fetch(new Request('https://edge.example/'), { ASSETS: { fetch: async () => new Response(null, { status: 404 }) } });
  assert.equal(unavailable.status, 502);
});

test('Pages 构建校验环境与输出目录，不能清理 VPS 目录', async () => {
  validatePagesEnvironment({ PUBLIC_GRAPHQL_URL: 'https://cms.example.com/graphql', PUBLIC_GTM_ID: 'GTM-ABC123' });
  for (const url of [undefined, 'invalid', 'http://cms.example.com/graphql', 'https://localhost/graphql', 'https://cms.local/graphql', 'https://user:secret@cms.example.com/graphql']) {
    assert.throws(() => validatePagesEnvironment({ PUBLIC_GRAPHQL_URL: url }), /HTTPS/);
  }
  assert.throws(() => validatePagesEnvironment({ PUBLIC_GRAPHQL_URL: 'https://cms.example.com/graphql', PUBLIC_GTM_ID: 'invalid' }), /GTM/);
  await assert.rejects(buildPages([], pathToFileURL(`${resolve('dist')}/`), 'https://belaroprecision.com'), /dist-pages/);
});

test('Pages 实际构建产物隔离内部文件，全部页面支持 Markdown', async () => {
  const worker = (await import('../dist-pages/_worker.js')).default;
  const sitemap = await readFile('dist-pages/sitemap.xml', 'utf8');
  const paths = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => new URL(match[1]).pathname);
  assert.ok(paths.length > 0);
  for (const path of paths) {
    const result = await worker.fetch(new Request(`https://edge.example${path}`, { headers: { Accept: 'text/markdown' } }), {});
    assert.equal(result.status, 200);
    const markdown = await result.text();
    assert.match(markdown, /^Source: https:\/\/belaroprecision.com\//);
    assert.match(markdown, /\n# /);
    assert.doesNotMatch(markdown, /<script|data-gravity-forms|turnstileSiteKey/);
  }
  await assert.rejects(access('dist-pages/_agent-markdown'));
  const routes = JSON.parse(await readFile('dist-pages/_routes.json', 'utf8'));
  assert.deepEqual(routes.include, ['/*']);
  for (const path of ['/_astro/*', '/images/*', '/robots.txt', '/sitemap.xml', '/favicon.svg']) assert.ok(routes.exclude.includes(path), path);
  assert.ok(!routes.exclude.some(path => path.startsWith('/_agent-markdown')));
  assert.ok(routes.include.length + routes.exclude.length <= 100);
  assert.match(await readFile('dist-pages/404.html', 'utf8'), /noindex/);
  assert.match(await readFile('dist-pages/_headers', 'utf8'), /immutable/);
  await access('dist/_agent-markdown/agent-markdown.conf');
});

test('Pages 构建校验客服变量，允许独立停用', () => {
  const base = { PUBLIC_GRAPHQL_URL: 'https://cms.example.com/graphql' };
  validatePagesEnvironment({ ...base, PUBLIC_LIVECHAT_ENABLED: 'false', PUBLIC_LIVECHAT_SCRIPT_URL: 'invalid' });
  for (const changes of [{ PUBLIC_LIVECHAT_ENABLED: 'invalid' }, { PUBLIC_LIVECHAT_SCRIPT_URL: 'http://chat.example.com/embed.js' }, { PUBLIC_LIVECHAT_CHANNEL_ID: 'invalid' }]) {
    assert.throws(() => validatePagesEnvironment({ ...base, ...changes }), /PUBLIC_LIVECHAT_/);
  }
});

test('Cloudflare 本地运行时 HTTP 协商、静态绕过与内部路径保护', { skip: !process.env.PAGES_BASE_URL }, async () => {
  const base = process.env.PAGES_BASE_URL;
  for (const path of ['/', '/about/', '/quality/index.html', '/contact/?process=milling']) {
    for (const accept of ['text/html', 'text/markdown', 'text/html;q=0.501, text/markdown;q=0.51']) {
      const result = await fetch(`${base}${path}`, { headers: { Accept: accept } });
      assert.equal(result.status, 200, `${path}: ${accept}`);
      assert.match(result.headers.get('content-type'), prefersMarkdown(accept) ? /^text\/markdown/ : /^text\/html/);
      assert.equal(result.headers.get('cache-control'), 'no-store');
      assert.equal(result.headers.get('vary'), 'Accept');
      assert.equal(result.headers.get('x-robots-tag'), 'noindex');
      await result.arrayBuffer();
    }
  }
  const redirect = await fetch(`${base}/about?x=1`, { redirect: 'manual' });
  assert.equal(redirect.status, 301);
  assert.equal(redirect.headers.get('location'), '/about/?x=1');
  const head = await fetch(`${base}/about/`, { method: 'HEAD', headers: { Accept: 'text/markdown' } });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  for (const path of ['/missing/', '/_agent-markdown/0.md', '/%5fagent-markdown/0.md', '/_worker.js', '/_routes.json']) {
    assert.equal((await fetch(`${base}${path}`)).status, 404, path);
  }
  const css = (await readFile('dist-pages/index.html', 'utf8')).match(/href="(\/_astro\/[^" ]+\.css)"/)[1];
  for (const path of ['/robots.txt', '/sitemap.xml', '/favicon.svg', '/images/machined-parts/precision-shaft-main.webp', css]) {
    const result = await fetch(`${base}${path}`, { headers: { Accept: 'text/markdown' } });
    assert.equal(result.status, 200, path);
    assert.equal(result.headers.get('x-robots-tag'), null, '静态资源应绕过 Worker');
    assert.notEqual(result.headers.get('content-type'), 'text/markdown; charset=utf-8');
    await result.arrayBuffer();
  }
});
