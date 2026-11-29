import { readFile, writeFile, rm, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { resolveLiveChatConfig } from '../src/lib/livechat-config.mjs';

export function validatePagesEnvironment(env) {
  resolveLiveChatConfig(env);
  let url;
  try { url = new URL(env.PUBLIC_GRAPHQL_URL); } catch {
    throw new Error('Pages 构建必须配置 PUBLIC_GRAPHQL_URL 为正式 HTTPS 后台地址');
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.hostname === 'localhost' || url.hostname.endsWith('.local')) {
    throw new Error('PUBLIC_GRAPHQL_URL 必须是正式 HTTPS 后台地址，且不能包含凭证');
  }
  if (env.PUBLIC_GTM_ID?.trim() && !/^GTM-[A-Z0-9]+$/.test(env.PUBLIC_GTM_ID.trim())) {
    throw new Error('PUBLIC_GTM_ID 格式无效');
  }
}

export async function buildPages(pages, dir, site) {
  // 仅允许处理独立的 Pages 输出目录，避免清理 VPS 产物或其他用户目录。
  if (resolve(fileURLToPath(dir)) !== resolve('dist-pages')) throw new Error('Pages 输出目录必须为 dist-pages');
  const content = [];
  const seenPaths = new Set();
  for (const [index, { pathname }] of pages.entries()) {
    const path = new URL(pathname, site).pathname;
    if (/^\/(?:blog\/article(?:\/|$)|404(?:\.html|\/|$))/.test(path)) continue;
    if (seenPaths.has(path)) continue;
    seenPaths.add(path);
    const html = await readFile(new URL(`.${path.replace(/\/?$/, '/')}index.html`, dir), 'utf8');
    if (/<meta\s+name="belaro-redirect"/.test(html)) continue;
    const noindex = /<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html);
    content.push({
      path: path.endsWith('/') ? path : `${path}/`,
      markdown: noindex ? null : await readFile(new URL(`_agent-markdown/${index}.md`, dir), 'utf8'),
      ...(noindex ? { noindex: true } : {}),
    });
  }
  const runtime = await readFile(new URL('../deploy/pages-worker.mjs', import.meta.url), 'utf8');
  const redirects = JSON.parse(await readFile(new URL('_agent-markdown/blog-redirects.json', dir), 'utf8'));
  await writeFile(new URL('_worker.js', dir), `${runtime}\nexport default createWorker(${JSON.stringify(content)}, ${JSON.stringify(site)}, ${JSON.stringify(redirects)});\n`);
  // 正文只存在于 Worker 模块中，静态层没有可绕过访问的 Markdown 文件。
  await rm(new URL('_agent-markdown/', dir), { recursive: true });
  const excludes = ['/_astro/*', '/images/*'];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isFile() && !entry.name.startsWith('_') && !entry.name.endsWith('.html')) excludes.push(`/${entry.name}`);
  }
  if (excludes.length + 1 > 100) throw new Error('Pages 路由规则超过 100 条，请收敛静态资源路径');
  await writeFile(new URL('_routes.json', dir), `${JSON.stringify({ version: 1, include: ['/*'], exclude: excludes }, null, 2)}\n`);
  await writeFile(new URL('_headers', dir), `/*
  X-Content-Type-Options: nosniff
/_astro/*
  Cache-Control: public, max-age=31536000, immutable
/images/*
  Cache-Control: public, max-age=86400
/404.html
  Cache-Control: no-store
  X-Robots-Tag: noindex
`);
  // 保留 Astro 生成的行业化错误页，避免被简陋的静态占位页覆盖。
  await readFile(new URL('404.html', dir), 'utf8');
}
