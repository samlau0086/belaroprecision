import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { validateJob } from '../scripts/cte-translation.mjs';
import { main, validatePackage } from '../scripts/blog-translation.mjs';

const env = { WP_TRANSLATION_URL: 'https://cms.example.com', WP_TRANSLATION_USER: 'test', WP_TRANSLATION_APP_PASSWORD: 'test-only' };
const bundle = () => ({
  kind: 'cte-job', source_id: 51, target_id: 107, job_id: 8, version: 'a'.repeat(64),
  languages: { source: 'en-us', target: 'zh-cn', frontend_locale: 'zh-CN' },
  fields: [{ id: 'title', tid: 11, source: 'CNC 5 axis', format: 'base64' }, { id: 'link', tid: 12, source: '/contact/', format: 'base64' }],
  translations: { title: '数控 5 轴', link: '/contact/' }, approved_unchanged: ['link'],
});

test('CTE 校验只提交任务版本和译文，不能混用旧保存', () => {
  assert.deepEqual(Object.keys(validateJob(bundle())), ['job_id', 'version', 'translations', 'approved_unchanged']);
  assert.throws(() => validatePackage(bundle()));
  assert.throws(() => validateJob({ kind: 'posts' }));
});

test('拒绝字段缺失重复、未知版本和语言、未审核原文及技术参数修改', () => {
  for (const mutate of [
    b => { b.source_id = 0; }, b => { b.job_id = 1.5; }, b => { b.version = 'bad'; }, b => { b.languages.source = 'fr'; },
    b => { b.fields.push(b.fields[0]); }, b => { b.fields[1].tid = 11; }, b => { b.translations.extra = '多余'; },
    b => { delete b.translations.title; }, b => { b.translations.title = ''; }, b => { b.translations.title = 'CNC 5 axis'; },
    b => { b.translations.title = '数控 6 轴'; }, b => { b.translations.title = '<script>5</script>'; },
    b => { b.translations.link = '/other/'; }, b => { b.approved_unchanged = ['missing']; }, b => { b.fields[0].format = 'json'; },
  ]) { const b = bundle(); mutate(b); assert.throws(() => validateJob(b)); }
});

test('HTML、短代码、URL 和空字段保留规则', () => {
  const b = bundle();
  b.fields[0].source = '<p><a href="https://example.com/5">CNC 5</a> [gallery id="5"]</p>';
  b.translations.title = '<p><a href="https://example.com/5">数控 5</a> [gallery id="5"]</p>';
  assert.doesNotThrow(() => validateJob(b));
  b.translations.title = b.translations.title.replace('example.com', 'evil.example');
  assert.throws(() => validateJob(b));
  b.fields[0].source = ''; b.translations.title = ''; b.approved_unchanged.push('title');
  assert.doesNotThrow(() => validateJob(b));
});

test('读取任务、离线校验、显式写入的 Agent 流程，无需人工 ZIP', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'belaro-cte-'));
  const original = globalThis.fetch;
  const calls = [];
  try {
    globalThis.fetch = async (url, options) => {
      calls.push({ url: url.href, options });
      const exported = bundle(); exported.translations = { title: '', link: '' }; exported.approved_unchanged = [];
      return { ok: true, json: async () => options.method === 'GET' ? exported : { status: 'needs-review', job_id: 8 } };
    };
    const path = join(dir, 'source.json');
    const translated = join(dir, 'translated.json');
    assert.match(await main(['job-export', '51', path], env), /无需手动/);
    assert.equal(JSON.parse(await readFile(path, 'utf8')).job_id, 8);
    await assert.rejects(main(['job-export', '51', path], env), { code: 'EEXIST' });
    await writeFile(translated, JSON.stringify(bundle()));
    assert.match(await main(['job-validate', translated], {}), /尚未写入/);
    const count = calls.length;
    await assert.rejects(main(['job-save', translated], env), /--write/);
    assert.equal(calls.length, count);
    assert.match(await main(['job-save', translated, '--write'], env), /needs-review/);
    assert.match(calls.at(-1).url, /\/cte\/posts\/51$/);
    assert.equal(calls.at(-1).options.method, 'POST');
    assert.equal(JSON.parse(calls.at(-1).options.body).job_id, 8);
    assert.equal(calls.at(-1).options.redirect, 'error');
    assert.deepEqual(Object.keys(JSON.parse(calls.at(-1).options.body)), ['job_id', 'version', 'translations', 'approved_unchanged']);
  } finally { globalThis.fetch = original; await rm(dir, { recursive: true }); }
});

test('失败写入不自动重试，已有译文和错文章不能导出为新任务', async () => {
  const original = globalThis.fetch;
  const dir = await mkdtemp(join(tmpdir(), 'belaro-cte-error-'));
  let calls = 0;
  try {
    const path = join(dir, 'translated.json'); await writeFile(path, JSON.stringify(bundle()));
    globalThis.fetch = async () => { calls++; return { ok: false, status: 409, json: async () => ({ message: 'secret' }) }; };
    await assert.rejects(main(['job-save', path, '--write'], env), /HTTP 409/);
    assert.equal(calls, 1);
    for (const exported of [bundle(), { ...bundle(), source_id: 52, translations: { title: '', link: '' } }]) {
      globalThis.fetch = async () => ({ ok: true, json: async () => exported });
      await assert.rejects(main(['job-export', '51', join(dir, 'source.json')], env));
    }
  } finally { globalThis.fetch = original; await rm(dir, { recursive: true }); }
});

test('兼容性配置只读请求，无写入', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (url, options) => {
      assert.match(url.href, /\/cte\/config$/);
      assert.equal(options.method, 'GET');
      assert.equal(options.body, undefined);
      return { ok: true, json: async () => ({ enabled: false, adapter: 'experimental-partial-cte-v1' }) };
    };
    assert.equal(JSON.parse(await main(['job-config'], env)).enabled, false);
  } finally { globalThis.fetch = original; }
});

const php = process.env.PHP_BINARY || 'php';
test('编辑器诊断仅 GET，过滤附加信息，拒绝非法参数、异常响应且失败不重试', async () => {
  const original = globalThis.fetch;
  let calls = 0;
  const diagnostic = () => ({ kind: 'cte-editor-diagnostics', source_id: 51, job_id: 8, secret: '隐藏', editor: {
    recorded_editor: 'wpml', effective_editor: 'wpml', job_editor: 'wpml', post_policy: 'cte', legacy_policy: 'wpml',
    ate_account_usable: false, local_manual: true, accepted: true, reason: 'explicit-cte', secret: '隐藏',
  } });
  try {
    globalThis.fetch = async (url, options) => {
      calls++;
      assert.match(url.href, /\/cte\/editor\/diagnostics\/posts\/51$/);
      assert.equal(options.method, 'GET'); assert.equal(options.body, undefined);
      return { ok: true, json: async () => diagnostic() };
    };
    const result = await main(['job-editor-diagnose', '51'], env);
    assert.doesNotMatch(result, /secret|隐藏/);
    assert.equal(calls, 1);
    for (const args of [[], ['0'], ['-1'], ['1.5'], ['9007199254740992'], ['51', '--write']]) await assert.rejects(main(['job-editor-diagnose', ...args], env), /用法/);
    assert.equal(calls, 1);
    for (const mutate of [d => { d.source_id = 52; }, d => { d.job_id = 0; }, d => { d.editor.reason = '秘密'; }, d => { d.editor.recorded_editor = '秘密'; }, d => { d.editor.accepted = false; }, d => { d.editor.ate_account_usable = 'false'; }]) {
      const bad = diagnostic(); mutate(bad);
      globalThis.fetch = async () => ({ ok: true, json: async () => bad });
      await assert.rejects(main(['job-editor-diagnose', '51'], env), /响应不兼容/);
    }
    calls = 0;
    globalThis.fetch = async () => { calls++; return { ok: false, status: 409, json: async () => ({ message: '秘密' }) }; };
    await assert.rejects(main(['job-editor-diagnose', '51'], env), /HTTP 409/);
    assert.equal(calls, 1);
  } finally { globalThis.fetch = original; }
});

test('编辑器证据与 none 兼容的 PHP 回归（替身）', { skip: spawnSync(php, ['-v']).error ? '未找到 PHP' : false }, () => {
  for (const args of [[], ['--wrong-version']]) {
    const result = spawnSync(php, ['tests/blog-cte-editor-plugin.test.php', ...args], { encoding: 'utf8' });
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
    assert.match(result.stdout, /全部通过/);
  }
});

test('CTE PHP 权限、任务状态、版本与保存回读（替身）', { skip: spawnSync(php, ['-v']).error ? '未找到 PHP，请设置 PHP_BINARY' : false }, () => {
  const result = spawnSync(php, ['tests/blog-cte-plugin.test.php'], { encoding: 'utf8' });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.match(result.stdout, /全部通过/);
  const disabled = spawnSync(php, ['tests/blog-cte-plugin.test.php', '--disabled'], { encoding: 'utf8' });
  assert.equal(disabled.status, 0, `${disabled.stdout}\n${disabled.stderr}`);
  assert.match(disabled.stdout, /默认关闭全部通过/);
});
