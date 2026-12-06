import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { getDefaultResultOrder } from 'node:dns';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { getGlobalDispatcher } from 'undici';
import { configuration, request, validatePackage, main } from '../scripts/blog-translation.mjs';

const env = { WP_TRANSLATION_URL: 'https://cms.example.com/sub/', WP_TRANSLATION_USER: 'translator', WP_TRANSLATION_APP_PASSWORD: 'test-only-password' };
const bundle = () => ({
  kind: 'posts', source_id: 10,
  languages: { source: 'en', target: 'zh-hans', frontend_locale: 'zh-CN' },
  source_version: 'a'.repeat(64), target_version: 'b'.repeat(64),
  fields: [{ id: 'post/title', source: 'CNC ±0.01 mm', format: 'text' }],
  translations: { 'post/title': '数控加工 ±0.01 mm' },
});

test('翻译 CLI 优先使用 IPv4 解析结果', () => {
  assert.equal(getDefaultResultOrder(), 'ipv4first');
});

test('配置要求 HTTPS、完整凭证并保留 WordPress 子目录', () => {
  const config = configuration(env);
  assert.equal(config.base, 'https://cms.example.com/sub/wp-json/belaro/v1/translations/');
  assert.match(config.authorization, /^Basic /);
  assert.throws(() => configuration({}));
  for (const url of ['http://cms.example.com', 'https://u:p@cms.example.com', 'https://cms.example.com/?secret=1', 'https://cms.example.com/#x']) {
    assert.throws(() => configuration({ ...env, WP_TRANSLATION_URL: url }));
  }
});

test('请求携带认证、拒绝重定向、GET 与 POST 分离', async () => {
  for (const body of [undefined, { translations: {} }]) {
    await request(configuration(env), 'posts/10', body, async (url, options) => {
      assert.equal(url.href, 'https://cms.example.com/sub/wp-json/belaro/v1/translations/posts/10');
      assert.equal(options.redirect, 'error');
      assert.equal(options.dispatcher, undefined);
      assert.equal(options.method, body ? 'POST' : 'GET');
      assert.equal(options.headers.Authorization, configuration(env).authorization);
      assert.equal(options.body, body ? JSON.stringify(body) : undefined);
      return { ok: true, json: async () => ({ target_id: 11 }) };
    });
  }
});

test('代理仅显式启用，拒绝带凭证及非法地址且不回显输入', () => {
  assert.equal(configuration(env).proxy, undefined);
  for (const proxy of ['http://127.0.0.1:12348', 'https://proxy.example.com:443/']) {
    assert.equal(configuration({ ...env, WP_TRANSLATION_PROXY: proxy }).proxy, new URL(proxy).origin);
  }
  for (const proxy of ['private-secret', 'socks5://private-secret', 'http://u:private-secret@proxy.test', 'http://proxy.test/private-secret', 'http://proxy.test/?private-secret', 'http://proxy.test/#private-secret']) {
    assert.throws(() => configuration({ ...env, WP_TRANSLATION_PROXY: proxy }), error =>
      error.message.includes('WP_TRANSLATION_PROXY') && !error.message.includes('private-secret'));
  }
});

test('代理请求各出口释放资源，POST 不重试或回退、不更改全局代理', async () => {
  const config = configuration({ ...env, WP_TRANSLATION_PROXY: 'http://127.0.0.1:12348' });
  const globalDispatcher = getGlobalDispatcher();
  for (const scenario of ['success', 'fetch', 'body', 'json', 'http']) {
    let calls = 0;
    let destroyed = 0;
    const dispatcher = { destroy: async () => { destroyed++; } };
    const pending = request(config, 'config', { translations: {} }, async (_, options) => {
      calls++;
      assert.equal(options.dispatcher, dispatcher);
      assert.equal(options.redirect, 'error');
      if (scenario === 'fetch') throw new Error('private-secret');
      return { ok: scenario !== 'http', status: scenario === 'http' ? 403 : 200, json: async () => {
        assert.equal(destroyed, 0);
        if (scenario === 'body') throw new Error('private-secret');
        if (scenario === 'json') throw new SyntaxError('private-secret');
        return { enabled: true };
      } };
    }, proxy => { assert.equal(proxy, config.proxy); return dispatcher; });
    if (scenario === 'success') assert.deepEqual(await pending, { enabled: true });
    else await assert.rejects(pending, error => !error.message.includes('private-secret'));
    assert.equal(calls, 1);
    assert.equal(destroyed, 1);
    assert.equal(getGlobalDispatcher(), globalDispatcher);
  }
});

test('真实本机 CONNECT 代理拒绝隧道时停止，认证不出现在 CONNECT 头', async () => {
  const server = createServer();
  let connections = 0;
  let headers;
  server.on('connect', (req, socket) => {
    connections++;
    headers = req.headers;
    socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const config = configuration({ ...env, WP_TRANSLATION_PROXY: `http://127.0.0.1:${server.address().port}` });
    await assert.rejects(request(config, 'config', { translations: {} }), error =>
      error.message.includes('未自动重试') && !error.message.includes(env.WP_TRANSLATION_APP_PASSWORD));
    assert.equal(connections, 1);
    assert.equal(headers.authorization, undefined);
    assert.equal(headers['proxy-authorization'], undefined);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

test('HTTP 和非 JSON 错误不输出响应中的凭证', async () => {
  await assert.rejects(request(configuration(env), 'config', undefined, async () => ({
    ok: false, status: 403, json: async () => ({ message: env.WP_TRANSLATION_APP_PASSWORD }),
  })), error => error.message.includes('403') && !error.message.includes(env.WP_TRANSLATION_APP_PASSWORD));
  await assert.rejects(request(configuration(env), 'config', undefined, async () => ({
    ok: true, status: 200, json: async () => { throw new SyntaxError(); },
  })));
});

test('错误诊断仅显示精确白名单原因，GET/POST 失败均不重试', async () => {
  const reason = '只允许明确使用经典编辑器的任务；不自动迁移 ATE。';
  for (const body of [undefined, { discard_existing: true }]) {
    let calls = 0;
    await assert.rejects(request(configuration(env), 'cte/retranslate/posts/56', body, async () => {
      calls++;
      return { ok: false, status: 409, json: async () => ({
        code: 'belaro_translation_error', message: reason,
        data: { status: 409, password: env.WP_TRANSLATION_APP_PASSWORD },
        stack: env.WP_TRANSLATION_APP_PASSWORD,
      }) };
    }), error => error.message.includes('belaro_translation_error') && error.message.includes(reason)
      && !error.message.includes(env.WP_TRANSLATION_APP_PASSWORD));
    assert.equal(calls, 1);
  }
});

test('未知、拼接、HTML、任意附加字段及不兼容错误结构全部隐藏', async () => {
  const secret = env.WP_TRANSLATION_APP_PASSWORD;
  const reason = '任务已完成或不是等待翻译/翻译中状态。';
  const cases = [
    { code: secret, message: secret, data: { status: 409 } },
    { code: 'belaro_translation_error', message: `${reason}${secret}`, data: { status: 409 } },
    { code: 'belaro_translation_error', message: `<html>${secret}</html>`, data: { status: 409 } },
    { code: 'belaro_translation_error', message: { password: secret }, data: { status: 409 } },
    { code: 'belaro_translation_error', message: reason, data: { status: 403, secret } },
    { code: 'belaro_translation_error', message: secret },
    [secret], null, secret,
  ];
  for (const data of cases) {
    await assert.rejects(request(configuration(env), 'config', undefined, async () => ({
      ok: false, status: 409, json: async () => data,
    })), error => error.message.includes('隐藏') && !error.message.includes(secret)
      && !error.message.includes('<html>') && !error.message.includes(reason));
  }
});

test('网络诊断区分超时、DNS、连接和 TLS，GET/POST 均只请求一次且不泄密', async () => {
  const codes = ['UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT',
    'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ECONNRESET', 'EPIPE', 'UND_ERR_SOCKET',
    'CERT_HAS_EXPIRED', 'ERR_TLS_CERT_ALTNAME_INVALID', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
    'UNABLE_TO_GET_ISSUER_CERT_LOCALLY', 'DEPTH_ZERO_SELF_SIGNED_CERT', 'SELF_SIGNED_CERT_IN_CHAIN'];
  const secret = env.WP_TRANSLATION_APP_PASSWORD;
  for (const code of codes) {
    for (const body of [undefined, { translations: { title: secret } }]) {
      let calls = 0;
      await assert.rejects(request(configuration(env), 'config', body, async () => {
        calls++;
        throw new TypeError(secret, { cause: Object.assign(new Error(secret), { code, url: secret }) });
      }), error => error.name === 'Error' && error.message.includes(code)
        && error.message.includes('未自动重试') && error.message.includes('无法据此确认')
        && !error.message.includes(secret) && !error.message.includes('cms.example.com')
        && error.cause === undefined);
      assert.equal(calls, 1);
    }
  }
});

test('超时、中止和未知异常仅输出固定分类，响应体连接错误不会误报为非 JSON', async () => {
  const secret = env.WP_TRANSLATION_APP_PASSWORD;
  for (const [error, expected] of [
    [new DOMException(secret, 'TimeoutError'), 'TimeoutError'],
    [new DOMException(secret, 'AbortError'), 'AbortError'],
    [Object.assign(new Error(secret), { code: 'ECONNRESET' }), 'ECONNRESET'],
    [new TypeError(secret, { cause: { code: secret, message: secret } }), '详情已隐藏'],
    [{ name: secret, code: secret, message: secret }, '详情已隐藏'],
    [null, '详情已隐藏'],
  ]) {
    for (const stage of ['fetch', 'body']) {
      let calls = 0;
      await assert.rejects(request(configuration(env), 'config', { translations: {} }, async () => {
        calls++;
        if (stage === 'fetch') throw error;
        return { ok: true, status: 200, json: async () => { throw error; } };
      }), failure => failure.message.includes(expected) && !failure.message.includes(secret)
        && failure.message.includes(stage === 'body' ? '读取响应体' : '发送请求或等待响应头'));
      assert.equal(calls, 1);
    }
  }
});

test('CLI 网络失败退出码为 1，保留安全分类而不是泛化 TypeError', () => {
  const stub = `globalThis.fetch = async () => { throw new TypeError('private-network-detail', { cause: { code: 'UND_ERR_CONNECT_TIMEOUT' } }); };`;
  const result = spawnSync(process.execPath, ['--import', `data:text/javascript,${encodeURIComponent(stub)}`,
    'scripts/blog-translation.mjs', 'job-config'], { encoding: 'utf8', env: { ...process.env, ...env } });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /连接超时（UND_ERR_CONNECT_TIMEOUT）/);
  assert.doesNotMatch(result.stderr, /private-network-detail|test-only-password|配置、JSON 或网络请求无效/);
  assert.equal(result.stdout, '');
});

test('翻译包通过后只提交版本和译文，不提交字段定义或来源 ID', () => {
  assert.deepEqual(Object.keys(validatePackage(bundle())), ['source_version', 'target_version', 'translations']);
});

test('文章与分类翻译包接受 en 和 en-us，拒绝其他来源语言', () => {
  for (const kind of ['posts', 'categories']) {
    for (const source of ['en', 'en-us']) {
      const b = bundle(); b.kind = kind; b.languages.source = source;
      assert.doesNotThrow(() => validatePackage(b));
    }
    for (const source of ['fr', 'zh-cn', 'en-gb', '', undefined]) {
      const b = bundle(); b.kind = kind; b.languages.source = source;
      assert.throws(() => validatePackage(b), /只允许英文/);
    }
  }
});

test('缺失、重复、额外字段及非法包拒绝保存', () => {
  const mutations = [
    b => { b.kind = 'pages'; }, b => { b.source_id = 0; },
    b => { b.languages.source = 'fr'; }, b => { b.source_version = 'invalid'; },
    b => { b.fields.push(b.fields[0]); }, b => { b.fields = [null]; },
    b => { b.translations = {}; }, b => { b.translations.extra = '额外'; },
    b => { b.translations['post/title'] = ' '; }, b => { b.approved_unchanged = 'post/title'; },
  ];
  for (const mutate of mutations) {
    const b = bundle(); mutate(b); assert.throws(() => validatePackage(b));
  }
});

test('技术参数及正负号不得变化，未翻译字段必须显式审核', () => {
  for (const value of ['数控加工 ±0.02 mm', '数控加工 0.01 mm']) {
    const b = bundle(); b.translations['post/title'] = value;
    assert.throws(() => validatePackage(b), /数字/);
  }
  const b = bundle(); b.translations['post/title'] = b.fields[0].source;
  assert.throws(() => validatePackage(b), /尚未翻译/);
  b.approved_unchanged = ['post/title'];
  assert.doesNotThrow(() => validatePackage(b));
});

test('本地离线校验无需凭证，写入必须传 --write', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'belaro-translation-'));
  try {
    const path = join(dir, 'post.json');
    await writeFile(path, JSON.stringify(bundle()));
    assert.match(await main(['validate', path], {}), /尚未写入/);
    await assert.rejects(main(['save', path], {}), /--write/);
  } finally { await rm(dir, { recursive: true }); }
});

test('导出不覆盖现有文件，保存使用包中原文路由', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'belaro-translation-'));
  const originalFetch = globalThis.fetch;
  try {
    const path = join(dir, 'post.json');
    const calls = [];
    const exported = bundle(); exported.languages.source = 'en-us'; exported.languages.target = 'zh-cn';
    globalThis.fetch = async (url, options) => {
      calls.push([url.href, options]);
      return { ok: true, json: async () => options.method === 'GET' ? exported : { target_id: 11, status: 'draft' } };
    };
    await main(['export', 'posts', '10', path], env);
    await assert.rejects(main(['export', 'posts', '10', path], env), { code: 'EEXIST' });
    assert.deepEqual(JSON.parse(await readFile(path, 'utf8')), exported);
    assert.match(await main(['save', path, '--write'], env), /draft/);
    assert.match(calls.at(-1)[0], /posts\/10$/);
    assert.equal(calls.at(-1)[1].method, 'POST');
  } finally {
    globalThis.fetch = originalFetch;
    await rm(dir, { recursive: true });
  }
});

const php = process.env.PHP_BINARY || 'php';
const available = spawnSync(php, ['-v'], { encoding: 'utf8' });
test('PHP 翻译插件行为测试（WordPress/WPML/ACF 替身，不代替真实联调）', { skip: available.error ? '未找到 PHP，请设置 PHP_BINARY 后执行' : false }, () => {
  const result = spawnSync(php, ['tests/blog-translation-plugin.test.php'], { encoding: 'utf8' });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.match(result.stdout, /全部通过/);
});
