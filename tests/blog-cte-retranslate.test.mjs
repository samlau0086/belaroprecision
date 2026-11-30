import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { validateJob, validateRetranslation } from '../scripts/cte-translation.mjs';
import { main, validatePackage } from '../scripts/blog-translation.mjs';

const env = { WP_TRANSLATION_URL: 'https://cms.example.com', WP_TRANSLATION_USER: 'test', WP_TRANSLATION_APP_PASSWORD: 'test-only' };
const bundle = () => ({
  kind: 'cte-retranslation', source_id: 51, target_id: 107, job_id: 8, version: 'a'.repeat(64), backup_version: 'b'.repeat(64),
  backup: JSON.stringify({ source_id: 51, target_id: 107, job_id: 8, source: { post: { ID: 51 }, meta: [] }, target: { post: { ID: 107 }, meta: [] }, job: { job_id: 8, original_doc_id: 51, elements: [{ field_data_translated: '旧译文备份' }] } }),
  languages: { source: 'en-us', target: 'zh-cn', frontend_locale: 'zh-CN' },
  fields: [{ id: 'title', tid: 11, source: 'CNC 5 axis', format: 'base64' }],
  translations: { title: '数控 5 轴' }, approved_unchanged: [],
});

test('独立重译包不能混用旧保存，必须携带备份并校验译文', () => {
  const b = bundle();
  assert.equal(validateRetranslation(b).backup, b.backup);
  assert.throws(() => validateJob(b));
  assert.throws(() => validatePackage(b));
  for (const mutate of [
    b => { b.kind = 'cte-job'; }, b => { delete b.backup; }, b => { b.backup = '{}'; }, b => { b.backup_version = 'bad'; },
    b => { b.backup = JSON.stringify({ ...JSON.parse(b.backup), job_id: 9 }); }, b => { b.translations.title = '数控 6 轴'; },
    b => { b.translations.title = ''; }, b => { b.translations.title = b.fields[0].source; }, b => { b.fields.push(b.fields[0]); },
  ]) { const b = bundle(); mutate(b); assert.throws(() => validateRetranslation(b)); }
});

test('重译导出含旧内容且新译文为空，导出不覆盖，保存需两个明确标志', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'belaro-retranslate-'));
  const original = globalThis.fetch;
  const calls = [];
  try {
    globalThis.fetch = async (url, options) => {
      calls.push({ url: url.href, options });
      return { ok: true, json: async () => options.method === 'GET' ? { ...bundle(), translations: { title: '' } } : { status: 'needs-review', backup_key: 'saved-backup' } };
    };
    const source = join(dir, 'source.json');
    const translated = join(dir, 'translated.json');
    assert.match(await main(['job-retranslate-export', '51', source], env), /旧内容备份/);
    assert.equal(JSON.parse(await readFile(source, 'utf8')).backup, bundle().backup);
    await assert.rejects(main(['job-retranslate-export', '51', source], env), { code: 'EEXIST' });
    await writeFile(translated, JSON.stringify(bundle()));
    assert.match(await main(['job-retranslate-validate', translated], {}), /尚未写入/);
    const count = calls.length;
    for (const flags of [[], ['--write'], ['--discard-existing'], ['--discard-existing', '--write', '--write']]) {
      await assert.rejects(main(['job-retranslate-save', translated, ...flags], env), /显式/);
    }
    await assert.rejects(main(['job-save', translated, '--write'], env));
    assert.equal(calls.length, count);
    assert.match(await main(['job-retranslate-save', translated, '--discard-existing', '--write'], env), /needs-review/);
    const last = calls.at(-1);
    assert.match(last.url, /\/cte\/retranslate\/posts\/51$/);
    const body = JSON.parse(last.options.body);
    assert.equal(body.discard_existing, true);
    assert.equal(body.backup, bundle().backup);
    assert.equal(last.options.redirect, 'error');
  } finally { globalThis.fetch = original; await rm(dir, { recursive: true }); }
});

test('重译错文章/非空导出拒绝，保存失败不自动重试、不输出敏感响应', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'belaro-retranslate-fail-'));
  const original = globalThis.fetch;
  let calls = 0;
  try {
    for (const b of [bundle(), { ...bundle(), source_id: 52, translations: { title: '' } }]) {
      globalThis.fetch = async () => ({ ok: true, json: async () => b });
      await assert.rejects(main(['job-retranslate-export', '51', join(dir, 'source.json')], env));
    }
    const path = join(dir, 'translated.json');
    await writeFile(path, JSON.stringify(bundle()));
    globalThis.fetch = async () => { calls++; return { ok: false, status: 409, json: async () => ({ message: 'secret' }) }; };
    await assert.rejects(main(['job-retranslate-save', path, '--discard-existing', '--write'], env), error => /HTTP 409/.test(error.message) && !/secret/.test(error.message));
    assert.equal(calls, 1);
  } finally { globalThis.fetch = original; await rm(dir, { recursive: true }); }
});

const php = process.env.PHP_BINARY || 'php';
test('差异诊断单次 GET、输出白名单、异常字段脱敏且不接受写入参数', async () => {
  const original = globalThis.fetch;
  const calls = [];
  const response = { kind: 'cte-field-diagnostics', source_id: 56, job_id: 17, target_id: 115, matches: false, total_differences: 1, truncated: false, differences: [{ field: 'title', change: 'data-changed', source: 'secret' }], backup: 'secret' };
  try {
    globalThis.fetch = async (url, options) => { calls.push({ url: url.href, options }); return { ok: true, json: async () => response }; };
    const result = JSON.parse(await main(['job-retranslate-diagnose', '56'], env));
    assert.equal(calls.length, 1);
    assert.match(calls[0].url, /\/cte\/retranslate\/diagnostics\/posts\/56$/);
    assert.equal(calls[0].options.method, 'GET');
    assert.equal(calls[0].options.body, undefined);
    assert.doesNotMatch(JSON.stringify(result), /secret|backup|source"/);
    for (const field of ['secret\ncontrol', 'title\n', '', 'x'.repeat(161), '中文字段']) {
      response.differences[0].field = field;
      assert.equal(JSON.parse(await main(['job-retranslate-diagnose', '56'], env)).differences[0].field, '[redacted]');
    }
    for (const mutate of [r => { r.source_id = 57; }, r => { r.matches = true; }, r => { r.truncated = true; }, r => { r.total_differences = -1; }, r => { r.differences[0].change = 'secret'; }]) {
      const invalid = structuredClone(response); mutate(invalid);
      globalThis.fetch = async () => ({ ok: true, json: async () => invalid });
      await assert.rejects(main(['job-retranslate-diagnose', '56'], env), /响应不兼容/);
    }
    for (const args of [[], ['56', '--write'], ['56', 'file.json'], ['9007199254740992']]) {
      globalThis.fetch = () => { assert.fail('参数错误不应发送请求'); };
      await assert.rejects(main(['job-retranslate-diagnose', ...args], env), /仅支持只读诊断/);
    }
    let failures = 0;
    globalThis.fetch = async () => { failures++; return { ok: false, status: 409, json: async () => ({ message: 'secret' }) }; };
    await assert.rejects(main(['job-retranslate-diagnose', '56'], env), error => /HTTP 409/.test(error.message) && !/secret/.test(error.message));
    assert.equal(failures, 1);
  } finally { globalThis.fetch = original; }
});

test('分类精确兼容诊断白名单、上限与旧服务端响应兼容', async () => {
  const original = globalThis.fetch;
  const response = { kind: 'cte-field-diagnostics', source_id: 56, job_id: 17, target_id: 115, matches: true, total_differences: 0, truncated: false, differences: [], total_omitted_term_fields: 2, omitted_term_fields: ['t_38', 'tdesc_38'], term_context: 'secret' };
  try {
    globalThis.fetch = async () => ({ ok: true, json: async () => response });
    const result = JSON.parse(await main(['job-retranslate-diagnose', '56'], env));
    assert.equal(result.matches, true);
    assert.equal(result.total_omitted_term_fields, 2);
    assert.deepEqual(result.omitted_term_fields, ['t_38', 'tdesc_38']);
    assert.doesNotMatch(JSON.stringify(result), /secret|term_context/);
    for (const mutate of [
      r => { delete r.omitted_term_fields; }, r => { delete r.total_omitted_term_fields; },
      r => { r.total_omitted_term_fields = 1; }, r => { r.total_omitted_term_fields = 4; },
      r => { r.omitted_term_fields = ['t_38', 't_38']; }, r => { r.omitted_term_fields[0] = 'body'; },
      r => { r.omitted_term_fields[0] = 't_38\n'; }, r => { r.omitted_term_fields[0] = 't_038'; },
      r => { r.omitted_term_fields[0] = { secret: true }; },
    ]) {
      const invalid = structuredClone(response); mutate(invalid);
      globalThis.fetch = async () => ({ ok: true, json: async () => invalid });
      await assert.rejects(main(['job-retranslate-diagnose', '56'], env), /响应不兼容/);
    }
    const limited = { ...response, total_omitted_term_fields: 202, omitted_term_fields: Array.from({ length: 200 }, (_, i) => `t_${i + 1}`) };
    globalThis.fetch = async () => ({ ok: true, json: async () => limited });
    assert.equal(JSON.parse(await main(['job-retranslate-diagnose', '56'], env)).omitted_term_fields.length, 200);
    const legacy = { ...response }; delete legacy.total_omitted_term_fields; delete legacy.omitted_term_fields;
    globalThis.fetch = async () => ({ ok: true, json: async () => legacy });
    assert.equal(JSON.parse(await main(['job-retranslate-diagnose', '56'], env)).total_omitted_term_fields, undefined);
  } finally { globalThis.fetch = original; }
});

test('重译 PHP 备份、原文一致性、权限、发布隔离和版本门禁（替身）', { skip: spawnSync(php, ['-v']).error ? '未找到 PHP，请设置 PHP_BINARY' : false }, () => {
  for (const args of [[], ['--retranslate-disabled'], ['--wrong-version'], ['--without-term-api']]) {
    const result = spawnSync(php, ['tests/blog-cte-retranslate-plugin.test.php', ...args], { encoding: 'utf8' });
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
    assert.match(result.stdout, /全部通过/);
  }
});
