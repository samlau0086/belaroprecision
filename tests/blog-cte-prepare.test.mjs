import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { main } from '../scripts/blog-translation.mjs';

const env = { WP_TRANSLATION_URL: 'https://cms.example.com', WP_TRANSLATION_USER: 'test', WP_TRANSLATION_APP_PASSWORD: 'test-only' };
const preview = () => ({ source_id: 56, translator: 'translator', translator_id: 2, status: 'ready', version: 'a'.repeat(64), languages: { source: 'en-us', target: 'zh-cn' } });

test('任务准备默认只预检，显式写入先 GET 后单次 POST，已有任务不重复写', async () => {
  const original = globalThis.fetch;
  try {
    for (const [args, status, methods] of [
      [['job-prepare', '56'], 'ready', ['GET']],
      [['job-prepare', '56', '--write'], 'ready', ['GET', 'POST']],
      [['job-prepare', '56', '--write'], 'existing', ['GET']],
    ]) {
      const calls = [];
      globalThis.fetch = async (url, options) => {
        assert.equal(url.pathname, '/wp-json/belaro/v1/translations/cte/prepare/56');
        calls.push(options.method);
        if (options.method === 'POST') assert.deepEqual(JSON.parse(options.body), { version: 'a'.repeat(64), translator: 'translator' });
        return { ok: true, json: async () => ({ ...preview(), status: options.method === 'POST' ? 'created' : status }) };
      };
      await main(args, env);
      assert.deepEqual(calls, methods);
    }
  } finally { globalThis.fetch = original; }
});

test('准备参数错误和预检异常不写入，失败不自动重试', async () => {
  const original = globalThis.fetch;
  let calls = 0;
  try {
    globalThis.fetch = async () => { calls++; throw new Error('不应调用'); };
    for (const args of [[], ['0'], ['56', '--force'], ['56', '--write', 'sam']]) await assert.rejects(main(['job-prepare', ...args], env));
    assert.equal(calls, 0);
    for (const changes of [{ source_id: 57 }, { translator: 'sam' }, { version: 'bad' }, { status: 'completed' }]) {
      calls = 0;
      globalThis.fetch = async () => { calls++; return { ok: true, json: async () => ({ ...preview(), ...changes }) }; };
      await assert.rejects(main(['job-prepare', '56', '--write'], env));
      assert.equal(calls, 1);
    }
    calls = 0;
    globalThis.fetch = async () => { calls++; return calls === 1 ? { ok: true, json: async () => preview() } : { ok: false, status: 500, json: async () => ({ secret: 'never-print' }) }; };
    await assert.rejects(main(['job-prepare', '56', '--write'], env), error => /HTTP 500/.test(error.message) && !error.message.includes('never-print'));
    assert.equal(calls, 2);
  } finally { globalThis.fetch = original; }
});

const php = process.env.PHP_BINARY || 'php';
test('取消空历史必须额外显式确认，绑定历史 ID，预检和失败均不重试', async () => {
  const original = globalThis.fetch;
  try {
    const history = { cancelled_job_id: 17, history_version: 'b'.repeat(64) };
    for (const [flags, changes, expected, error] of [
      [[], history, ['GET'], false],
      [['--recreate-cancelled'], history, ['GET'], false],
      [['--write'], history, ['GET'], true],
      [['--recreate-cancelled', '--write'], history, ['GET', 'POST'], false],
      [['--write', '--recreate-cancelled'], history, ['GET', 'POST'], false],
      [['--recreate-cancelled', '--write'], {}, ['GET'], true],
      [['--write'], { ...history, cancelled_job_id: '17' }, ['GET'], true],
      [['--write'], { ...history, history_version: 'bad' }, ['GET'], true],
    ]) {
      const calls = [];
      globalThis.fetch = async (_url, options) => {
        calls.push(options.method);
        if (options.method === 'POST') assert.deepEqual(JSON.parse(options.body), { version: 'a'.repeat(64), translator: 'translator', cancelled_job_id: 17 });
        return { ok: true, json: async () => ({ ...preview(), ...changes, ...(options.method === 'POST' ? { status: 'created', job_id: 18 } : {}) }) };
      };
      const run = main(['job-prepare', '56', ...flags], env);
      if (error) await assert.rejects(run); else await run;
      assert.deepEqual(calls, expected);
    }
    let calls = 0;
    globalThis.fetch = async () => { calls++; return calls === 1 ? { ok: true, json: async () => ({ ...preview(), ...history }) } : { ok: false, status: 409, json: async () => ({ secret: 'hidden' }) }; };
    await assert.rejects(main(['job-prepare', '56', '--recreate-cancelled', '--write'], env), /HTTP 409/);
    assert.equal(calls, 2);
    calls = 0;
    await assert.rejects(main(['job-prepare', '56', '--recreate-cancelled', '--recreate-cancelled', '--write'], env));
    assert.equal(calls, 0);
  } finally { globalThis.fetch = original; }
});

test('准备接口 PHP 权限、幂等、失败保护、默认关闭及版本门禁（替身）', { skip: spawnSync(php, ['-v']).error ? '未找到 PHP，请设置 PHP_BINARY' : false }, () => {
  for (const args of [[], ['--disabled'], ['--wrong-version']]) {
    const result = spawnSync(php, ['tests/blog-cte-prepare-plugin.test.php', ...args], { encoding: 'utf8' });
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
    assert.match(result.stdout, /全部通过/);
  }
});
