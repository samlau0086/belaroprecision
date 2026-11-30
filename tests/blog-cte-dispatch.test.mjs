import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { main } from '../scripts/blog-translation.mjs';

const env = { WP_TRANSLATION_URL: 'https://cms.example.com', WP_TRANSLATION_USER: 'test', WP_TRANSLATION_APP_PASSWORD: 'test-only' };
const preview = action => ({ status: action === 'reuse' ? 'existing' : 'ready', action, source_id: 56, job_id: action === 'create' ? 0 : 17, target_id: action === 'create' ? 0 : 115, translator: 'translator', translator_id: 2, version: 'a'.repeat(64), languages: { source: 'en-us', target: 'zh-cn' } });
const saved = action => ({ ...preview(action), status: { create: 'created', assign: 'assigned', resend: 'resent' }[action], job_id: action === 'assign' ? 17 : 18, version: 'b'.repeat(64), previous_job_id: 17, backup_key: `belaro_cte_dispatch_56_${'a'.repeat(64)}` });
const response = data => ({ ok: true, json: async () => data });

test('独立分配默认只读，四种操作精确绑定预检，复用不写入且输出白名单', async () => {
  const original = globalThis.fetch;
  try {
    for (const action of ['create', 'assign', 'resend', 'reuse']) {
      for (const write of [false, true]) {
        const calls = [];
        globalThis.fetch = async (url, options) => {
          assert.equal(url.pathname, '/wp-json/belaro/v1/translations/cte/dispatch/56');
          calls.push(options.method);
          if (options.method === 'POST') assert.deepEqual(JSON.parse(options.body), { version: 'a'.repeat(64), translator: 'translator', action, job_id: preview(action).job_id, resend_completed: action === 'resend' });
          return response({ ...(options.method === 'POST' ? saved(action) : preview(action)), secret: 'never-print', languages: { source: 'en-us', target: 'zh-cn', secret: 'never-print' } });
        };
        const result = await main(['job-dispatch', '56', ...(action === 'resend' && write ? ['--resend-completed'] : []), ...(write ? ['--write'] : [])], env);
        assert.deepEqual(calls, write && action !== 'reuse' ? ['GET', 'POST'] : ['GET']);
        assert.equal(JSON.parse(result).action, action);
        assert.ok(!result.includes('never-print'));
      }
    }
  } finally { globalThis.fetch = original; }
});

test('非法参数零请求，重送确认与操作不符只预检，不兼容预检不写入', async () => {
  const original = globalThis.fetch;
  let calls = 0;
  try {
    globalThis.fetch = async () => { calls++; throw new Error('不应请求'); };
    for (const args of [[], ['0'], ['9007199254740992'], ['56', '--force'], ['56', '--write', '--write'], ['56', '--resend-completed', '--resend-completed']]) await assert.rejects(main(['job-dispatch', ...args], env));
    assert.equal(calls, 0);
    for (const [action, flags] of [['resend', ['--write']], ['assign', ['--resend-completed', '--write']], ['create', ['--resend-completed', '--write']]]) {
      calls = 0;
      globalThis.fetch = async () => { calls++; return response(preview(action)); };
      await assert.rejects(main(['job-dispatch', '56', ...flags], env));
      assert.equal(calls, 1);
    }
    for (const changes of [{ source_id: 57 }, { translator: 'other' }, { translator_id: 0 }, { action: 'unknown' }, { version: 'bad' }, { job_id: 0 }, { status: 'completed' }, { target_id: -1 }, { languages: { source: 'en-us', target: 'fr' } }]) {
      calls = 0;
      globalThis.fetch = async () => { calls++; return response({ ...preview('assign'), ...changes }); };
      await assert.rejects(main(['job-dispatch', '56', '--write'], env));
      assert.equal(calls, 1);
    }
  } finally { globalThis.fetch = original; }
});

test('写后归属、目标、任务和备份异常立即停止，HTTP及网络失败不重试', async () => {
  const original = globalThis.fetch;
  try {
    for (const changes of [{ translator_id: 3 }, { target_id: 116 }, { job_id: 18 }, { previous_job_id: 16 }, { backup_key: 'invalid' }, { status: 'ready' }, { action: 'resend', status: 'resent', job_id: 18 }]) {
      let calls = 0;
      globalThis.fetch = async () => response(++calls === 1 ? preview('assign') : { ...saved('assign'), ...changes });
      await assert.rejects(main(['job-dispatch', '56', '--write'], env));
      assert.equal(calls, 2);
    }
    for (const network of [false, true]) {
      let calls = 0;
      globalThis.fetch = async () => {
        if (++calls === 1) return response(preview('assign'));
        if (network) throw new Error('never-print');
        return { ok: false, status: 500, json: async () => ({ message: 'never-print' }) };
      };
      await assert.rejects(main(['job-dispatch', '56', '--write'], env), error => !error.message.includes('never-print'));
      assert.equal(calls, 2);
    }
    let calls = 0;
    globalThis.fetch = async () => response(++calls === 1 ? preview('resend') : { ...saved('resend'), job_id: 17 });
    await assert.rejects(main(['job-dispatch', '56', '--resend-completed', '--write'], env));
    assert.equal(calls, 2);
  } finally { globalThis.fetch = original; }
});

const php = process.env.PHP_BINARY || 'php';
test('独立分配 PHP 保护、失败、默认关闭及版本门禁（替身）', { skip: spawnSync(php, ['-v']).error ? '未找到 PHP，请设置 PHP_BINARY' : false }, () => {
  for (const args of [[], ['--disabled'], ['--wrong-version']]) {
    const result = spawnSync(php, ['tests/blog-cte-dispatch-plugin.test.php', ...args], { encoding: 'utf8' });
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
    assert.match(result.stdout, /全部通过/);
  }
});
