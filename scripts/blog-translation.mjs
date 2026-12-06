import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setDefaultResultOrder } from 'node:dns';
import { ProxyAgent, fetch as proxyFetch } from 'undici';
import { validateJob, validateRetranslation } from './cte-translation.mjs';

// 生产域名同时提供 IPv4/IPv6；当前执行环境的 IPv6 路由不可用时，
// 优先 IPv4 可避免 Undici 在建立连接阶段因错误地址触发超时。
setDefaultResultOrder('ipv4first');

// 只输出本地白名单中的常量，不回显服务端任意文本、堆栈或 data 附加字段。
const safeErrorReasons = new Map([
  ['belaro_translation_error', [
    '任务已完成或不是等待翻译/翻译中状态。',
    '任务翻译员与预期账号不符；不能代替其他翻译员写入。',
    '只允许明确使用经典编辑器的任务；不自动迁移 ATE。',
    '任务编辑器证据不符合本地 CTE 条件；请先运行 job-editor-diagnose，不自动迁移 ATE。',
    '已有译文状态或权限不允许此操作。',
    '中文草稿语言关联不一致。',
    'WPML 任务结构或文章关联不兼容。',
    '任务缺少有效翻译记录标识。',
    '任务语言不匹配。',
    '没有对应中文任务；请在 WPML 中创建本地 CTE 任务并分配给接口账号。',
    '任务缺少可翻译单元。',
    'WPML 字段结构不兼容。',
    '任务包含重复字段或不支持的编码；需人工核查。',
    '原文字段不是有效 UTF-8/base64，拒绝猜测解码。',
    '任务已有译文或人工进度，禁止覆盖。',
    '只允许未完成的本地手动 CTE 任务；请在 WPML 后台更新任务，不自动新建或迁移。',
    '完整任务关联不一致。',
    '完整任务缺少字段。',
    '完整任务字段结构不兼容。',
    '无法核对当前英文包。',
    '当前英文包编码不兼容。',
    'CTE 任务原文与当前英文包不一致（含新增/删除字段）；请先在 WPML 后台更新任务。分类裁剪等无法精确核对的包也需人工处理。',
    '重新翻译接口未启用；请先完成测试站联调。',
    '重新翻译仅适配 WPML 5.4.1 及其原文包 API。',
    '重新翻译权限或依赖不满足。',
    '此文章已有 Agent 写入锁；请先核实后台，不自动重试。',
    '原文、任务、草稿或配置已变化，请重新读取；不要重试旧写入。',
    '任务分配开关、版本或依赖不满足。',
    '任务属于其他译员或归属冲突，禁止抢占。',
    '未分配任务已有内容或进度，禁止领取。',
    '活动任务原文已过期或状态不兼容；请后台核查，不自动替换。',
    '存在更早任务历史，原生送翻可能清理字段；请人工处理。',
    '仅允许已完成且英文确有更新的 translator 任务重新送翻。',
    '当前策略不能安全创建本地 CTE 任务。',
    '准备操作备份失败或版本已执行；未调用 WPML。',
    '操作回读异常；可能部分完成，不自动重试或回滚。',
  ]],
  ['belaro_dispatch_forbidden', ['需要独立任务准备与分配权限。']],
  ['belaro_dispatch_dependency', ['缺少 Belaro 翻译插件。']],
  ['belaro_retranslate_forbidden', ['需要独立重新翻译权限。']],
  ['belaro_translation_forbidden', ['需要专用翻译权限。']],
  ['belaro_translation_https', ['翻译接口仅允许 HTTPS。']],
  ['belaro_cte_dependency', ['缺少 Belaro Translation / CTE 插件。', '缺少 Belaro Agent Translation 插件。']],
  ['belaro_translation_internal', ['翻译处理异常，请管理员检查服务端日志；不要盲目重复提交。']],
]);

function safeErrorDiagnostic(data, status) {
  if (!data || Array.isArray(data) || typeof data !== 'object' || data.data?.status !== status) {
    return '安全诊断：响应结构不兼容，详情已隐藏。';
  }
  const reasons = safeErrorReasons.get(data.code);
  if (!reasons) return '安全诊断：未知错误码，详情已隐藏，请管理员检查日志。';
  const reason = reasons.find(value => value === data.message);
  return `错误码：${data.code}；安全原因：${reason ?? '未收录的错误原因，详情已隐藏，请管理员检查日志。'}`;
}

export function configuration(env = process.env) {
  const { WP_TRANSLATION_URL: address, WP_TRANSLATION_USER: user, WP_TRANSLATION_APP_PASSWORD: password } = env;
  if (!address || !user || !password) throw new Error('请配置 WP_TRANSLATION_URL、WP_TRANSLATION_USER、WP_TRANSLATION_APP_PASSWORD。');
  const url = new URL(address);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw new Error('WordPress 地址必须为不含凭证、查询和片段的 HTTPS URL。');
  }
  let proxy;
  if (env.WP_TRANSLATION_PROXY) {
    try {
      const parsed = new URL(env.WP_TRANSLATION_PROXY);
      if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname || parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) throw new Error();
      proxy = parsed.origin;
    } catch {
      throw new Error('WP_TRANSLATION_PROXY 必须为不含凭证、路径、查询和片段的 HTTP/HTTPS 代理地址。');
    }
  }
  return { base: `${url.href.replace(/\/$/, '')}/wp-json/belaro/v1/translations/`, authorization: `Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`, ...(proxy ? { proxy } : {}) };
}

const safeNetworkReasons = new Map([
  ['UND_ERR_CONNECT_TIMEOUT', '连接超时'],
  ['UND_ERR_HEADERS_TIMEOUT', '等待响应头超时'],
  ['UND_ERR_BODY_TIMEOUT', '读取响应体超时'],
  ['ETIMEDOUT', '网络超时'],
  ['ENOTFOUND', 'DNS 解析失败'],
  ['EAI_AGAIN', 'DNS 暂时不可用'],
  ['ECONNREFUSED', '连接被拒绝'],
  ['ECONNRESET', '连接被重置'],
  ['EPIPE', '连接写入中断'],
  ['UND_ERR_SOCKET', '连接中断'],
  ['CERT_HAS_EXPIRED', 'TLS 证书已过期'],
  ['ERR_TLS_CERT_ALTNAME_INVALID', 'TLS 证书主机名不匹配'],
  ['UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'TLS 证书链验证失败'],
  ['UNABLE_TO_GET_ISSUER_CERT_LOCALLY', 'TLS 证书颁发机构验证失败'],
  ['DEPTH_ZERO_SELF_SIGNED_CERT', 'TLS 自签名证书不受信任'],
  ['SELF_SIGNED_CERT_IN_CHAIN', 'TLS 证书链包含不受信任的自签名证书'],
]);

function networkFailure(error, stage) {
  // 仅输出固定分类和精确白名单代码，不携带原始异常、cause、URL 或凭证。
  const code = [error?.cause?.code, error?.code].find(value => safeNetworkReasons.has(value));
  const reason = code ? `${safeNetworkReasons.get(code)}（${code}）`
    : error?.name === 'TimeoutError' ? '请求超时（TimeoutError）'
      : error?.name === 'AbortError' ? '请求已中止（AbortError）'
        : '未知网络或传输错误，详情已隐藏';
  return new Error(`翻译接口网络请求失败（${stage}）：${reason}。无法据此确认服务端是否已写入；请先核对 CTE、任务及后台日志，未自动重试。`);
}

export async function request(config, path, body, fetchImpl = config.proxy ? proxyFetch : fetch, dispatcherFactory = proxy => new ProxyAgent(proxy)) {
  const url = new URL(path, config.base);
  const options = {
    method: body === undefined ? 'GET' : 'POST',
    redirect: 'error',
    headers: { Authorization: config.authorization, Accept: 'application/json', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(30000),
  };
  let result;
  let dispatcher;
  try {
    try {
      // 仅本次请求显式使用代理；不修改全局 dispatcher，不回退直连或重试。
      if (config.proxy) options.dispatcher = dispatcher = dispatcherFactory(config.proxy);
      result = await fetchImpl(url, options);
    } catch (error) {
      throw networkFailure(error, '发送请求或等待响应头');
    }
    let data;
    try {
      data = await result.json();
    } catch (error) {
      if (error?.name !== 'SyntaxError') throw networkFailure(error, '读取响应体');
      data = null;
    }
    // 白名单诊断不改变请求次数、写入确认或错误后的停止行为。
    if (!result.ok || !data || typeof data !== 'object') {
      const diagnostic = result.ok ? '安全诊断：响应不是有效 JSON 对象。' : safeErrorDiagnostic(data, result.status);
      throw new Error(`翻译接口请求失败（HTTP ${result.status}）。${diagnostic} 请检查权限、版本冲突、依赖分类或后台日志；不要自动重试写入。`);
    }
    return data;
  } finally {
    // JSON 已消费或请求已失败，直接释放连接；清理异常不覆盖原始安全诊断。
    if (dispatcher) await dispatcher.destroy().catch(() => {});
  }
}

export function validatePackage(bundle) {
  if (!bundle || !['posts', 'categories'].includes(bundle.kind) || !Number.isSafeInteger(bundle.source_id) || bundle.source_id < 1) {
    throw new Error('翻译包的 kind 或 source_id 无效。');
  }
  if (!['en', 'en-us'].includes(bundle.languages?.source) || bundle.languages?.frontend_locale !== 'zh-CN') throw new Error('只允许英文（en 或 en-us）到简体中文的翻译包。');
  for (const key of ['source_version', 'target_version']) {
    if (!/^[a-f0-9]{64}$/.test(bundle[key])) throw new Error('翻译包缺少有效版本。');
  }
  const entries = bundle.fields;
  const translations = bundle.translations;
  if (!Array.isArray(entries) || !translations || Array.isArray(translations) || typeof translations !== 'object') throw new Error('翻译字段格式错误。');
  if (bundle.approved_unchanged !== undefined && (!Array.isArray(bundle.approved_unchanged) || bundle.approved_unchanged.some(id => typeof id !== 'string'))) throw new Error('approved_unchanged 必须为字段 ID 数组。');
  if (entries.some(field => !field || typeof field.id !== 'string' || typeof field.source !== 'string' || !['text', 'html', 'multiline'].includes(field.format))) throw new Error('翻译字段定义无效。');
  const ids = entries.map(field => field.id);
  if (new Set(ids).size !== ids.length || Object.keys(translations).length !== ids.length) throw new Error('翻译字段不完整或重复。');
  for (const field of entries) {
    if (!Object.hasOwn(translations, field.id)) throw new Error('翻译字段缺失。');
    const value = translations[field.id];
    if (typeof value !== 'string' || !value.trim()) throw new Error('译文不能为空。');
    if (value === field.source && !bundle.approved_unchanged?.includes(field.id)) throw new Error(`字段 ${field.id} 尚未翻译。确需保留的品牌或术语经人工审核后加入 approved_unchanged。`);
    // 不用模型推断数值；保守比较数字序列，避免修改公差、牌号及链接中的数字。
    const numbers = text => text.match(/[-+±]?\d+(?:\.\d+)?/g) || [];
    if (JSON.stringify(numbers(value)) !== JSON.stringify(numbers(field.source))) throw new Error(`字段 ${field.id} 的数字序列发生变化，请保留原始技术参数。`);
  }
  return { source_version: bundle.source_version, target_version: bundle.target_version, translations };
}

// 响应也按白名单重建，防止服务端附加内容被意外打印。
function fieldDiagnostics(data, sourceId) {
  const fail = () => { throw new Error('字段差异诊断响应不兼容；详情已隐藏，未发送写入。'); };
  const changes = ['added', 'removed', 'data-changed', 'format-changed', 'data-and-format-changed'];
  if (data.kind !== 'cte-field-diagnostics' || data.source_id !== sourceId || !Number.isSafeInteger(data.job_id) || data.job_id < 1 || !Number.isSafeInteger(data.target_id) || data.target_id < 0 || typeof data.matches !== 'boolean' || !Number.isSafeInteger(data.total_differences) || data.total_differences < 0 || typeof data.truncated !== 'boolean' || !Array.isArray(data.differences)) fail();
  if (data.matches !== (data.total_differences === 0) || data.truncated !== (data.total_differences > 200) || data.differences.length !== Math.min(data.total_differences, 200)) fail();
  const differences = data.differences.map(item => {
    if (!item || typeof item.field !== 'string' || !changes.includes(item.change)) fail();
    const field = item.field.length > 0 && item.field.length <= 160 && !/[^A-Za-z0-9_:.\[\]/-]/.test(item.field) ? item.field : '[redacted]';
    return { field, change: item.change };
  });
  const result = { kind: data.kind, source_id: sourceId, job_id: data.job_id, target_id: data.target_id, matches: data.matches, total_differences: data.total_differences, truncated: data.truncated, differences };
  // 新服务器明确列出精确兼容项，旧服务器缺少这两个属性时仍可诊断。
  if ('total_omitted_term_fields' in data || 'omitted_term_fields' in data) {
    if (!Number.isSafeInteger(data.total_omitted_term_fields) || data.total_omitted_term_fields < 0 || data.total_omitted_term_fields % 2 !== 0 || !Array.isArray(data.omitted_term_fields) || data.omitted_term_fields.length !== Math.min(data.total_omitted_term_fields, 200)) fail();
    if (data.omitted_term_fields.some(field => typeof field !== 'string' || field.length > 160 || !/^t(?:desc)?_[1-9][0-9]*$/.test(field) || /[^A-Za-z0-9_]/.test(field)) || new Set(data.omitted_term_fields).size !== data.omitted_term_fields.length) fail();
    result.total_omitted_term_fields = data.total_omitted_term_fields;
    result.omitted_term_fields = [...data.omitted_term_fields];
  }
  return result;
}

// 准备能力只回显固定字段，避免异常响应夹带内容、凭证或服务器详情。
function dispatchResult(data, sourceId, written = false) {
  const states = written ? { create: 'created', assign: 'assigned', resend: 'resent' } : { create: 'ready', assign: 'ready', resend: 'ready', reuse: 'existing' };
  if (!data || Array.isArray(data) || data.source_id !== sourceId || states[data.action] !== data.status || data.translator !== 'translator' || !Number.isSafeInteger(data.translator_id) || data.translator_id < 1 || !Number.isSafeInteger(data.job_id) || data.job_id < (data.action === 'create' && !written ? 0 : 1) || (data.action === 'create' && !written && data.job_id !== 0) || !Number.isSafeInteger(data.target_id) || data.target_id < 0 || (data.action === 'resend' && data.target_id < 1) || !/^[a-f0-9]{64}$/.test(data.version) || !['en', 'en-us'].includes(data.languages?.source) || data.languages?.target !== 'zh-cn') throw new Error('任务准备与分配响应不兼容；停止操作，写入可能已完成，请人工核查。');
  const result = Object.fromEntries(['status', 'action', 'source_id', 'job_id', 'target_id', 'translator', 'translator_id', 'version'].map(key => [key, data[key]]));
  result.languages = { source: data.languages.source, target: 'zh-cn' };
  if (written && data.action !== 'create') {
    if (!Number.isSafeInteger(data.previous_job_id) || data.previous_job_id < 1 || typeof data.backup_key !== 'string' || !new RegExp(`^belaro_cte_dispatch_${sourceId}_[a-f0-9]{64}$`).test(data.backup_key)) throw new Error('准备操作回读不兼容；停止并核查，不重试写入。');
    result.previous_job_id = data.previous_job_id;
    result.backup_key = data.backup_key;
  }
  return result;
}

function editorDiagnostics(data, sourceId) {
  const fail = () => { throw new Error('编辑器诊断响应不兼容；详情已隐藏，未写入。'); };
  if (!data || data.kind !== 'cte-editor-diagnostics' || data.source_id !== sourceId || !Number.isSafeInteger(data.job_id) || data.job_id < 1) fail();
  const source = data.editor;
  if (!source || typeof source !== 'object' || Array.isArray(source)) fail();
  const editor = {};
  for (const key of ['recorded_editor', 'effective_editor', 'job_editor']) {
    if (!['wpml', 'ate', 'none', 'wp', 'unknown'].includes(source[key])) fail();
    editor[key] = source[key];
  }
  for (const [key, allowed] of [['post_policy', ['cte', 'ate', 'wp', 'unknown']], ['legacy_policy', ['wpml', 'ate', 'unknown']]]) {
    if (!allowed.includes(source[key])) fail();
    editor[key] = source[key];
  }
  if (![true, false, null].includes(source.ate_account_usable) || typeof source.local_manual !== 'boolean' || typeof source.accepted !== 'boolean'
    || !['unverified-editor', 'nonlocal-or-automatic', 'ate', 'explicit-cte', 'unbound-cte-policy', 'unsupported-unbound'].includes(source.reason)
    || source.accepted !== ['explicit-cte', 'unbound-cte-policy'].includes(source.reason)) fail();
  for (const key of ['ate_account_usable', 'local_manual', 'accepted', 'reason']) editor[key] = source[key];
  return { kind: 'cte-editor-diagnostics', source_id: sourceId, job_id: data.job_id, editor };
}

export async function main(args = process.argv.slice(2), env = process.env) {
  const [command, ...rest] = args;
  if (command === 'help' || !command) {
    return '用法：config | job-config | job-editor-diagnose <英文文章ID> | job-dispatch <英文文章ID> [--resend-completed] [--write] | job-prepare <英文文章ID> [--recreate-cancelled] [--write] | job-export <英文文章ID> <新JSON路径> | job-validate <任务JSON路径> | job-save <任务JSON路径> --write | job-retranslate-diagnose <英文文章ID> | job-retranslate-export <英文文章ID> <新JSON路径> | job-retranslate-validate <重译JSON路径> | job-retranslate-save <重译JSON路径> --discard-existing --write | export posts|categories <原文ID> <新JSON路径> | validate <JSON路径> | save <JSON路径> --write';
  }
  if (command === 'job-retranslate-validate' || command === 'job-retranslate-save') {
    const saving = command === 'job-retranslate-save';
    if (!rest[0] || rest.length !== (saving ? 3 : 1) || (saving && (rest[1] !== '--discard-existing' || rest[2] !== '--write'))) throw new Error('重新翻译保存必须显式传入 job-retranslate-save <重译JSON路径> --discard-existing --write。');
    const bundle = JSON.parse(await readFile(resolve(rest[0]), 'utf8'));
    const body = validateRetranslation(bundle);
    if (!saving) return '重新翻译包本地校验通过；备份须保持原样，尚未写入 WPML。';
    return JSON.stringify(await request(configuration(env), `cte/retranslate/posts/${bundle.source_id}`, { ...body, discard_existing: true }), null, 2);
  }
  if (command === 'job-validate' || command === 'job-save') {
    if (!rest[0] || rest.length !== (command === 'job-save' ? 2 : 1) || (command === 'job-save' && rest[1] !== '--write')) throw new Error('CTE 保存必须显式传入 job-save <任务JSON路径> --write。');
    const bundle = JSON.parse(await readFile(resolve(rest[0]), 'utf8'));
    const body = validateJob(bundle);
    if (command === 'job-validate') return 'CTE 任务包本地校验通过；尚未写入 WPML。';
    const result = await request(configuration(env), `cte/posts/${bundle.source_id}`, body);
    return JSON.stringify(result, null, 2);
  }
  if (command === 'validate' || command === 'save') {
    if (!rest[0] || rest.length !== (command === 'save' ? 2 : 1) || (command === 'save' && rest[1] !== '--write')) throw new Error('保存必须显式传入 save <JSON路径> --write；本地校验使用 validate <JSON路径>。');
    const bundle = JSON.parse(await readFile(resolve(rest[0]), 'utf8'));
    const body = validatePackage(bundle);
    if (command === 'validate') return '翻译包本地校验通过；尚未写入 WordPress。';
    const result = await request(configuration(env), `${bundle.kind}/${bundle.source_id}`, body);
    return JSON.stringify(result, null, 2);
  }
  const config = configuration(env);
  if (command === 'job-editor-diagnose') {
    if (rest.length !== 1 || !/^[1-9]\d*$/.test(rest[0]) || !Number.isSafeInteger(Number(rest[0]))) throw new Error('用法：job-editor-diagnose <英文文章ID>；仅支持只读诊断，不接受写入参数。');
    return JSON.stringify(editorDiagnostics(await request(config, `cte/editor/diagnostics/posts/${rest[0]}`), Number(rest[0])), null, 2);
  }
  if (command === 'job-dispatch') {
    const flags = rest.slice(1);
    if (!/^[1-9]\d*$/.test(rest[0] || '') || !Number.isSafeInteger(Number(rest[0])) || new Set(flags).size !== flags.length || flags.some(flag => !['--write', '--resend-completed'].includes(flag))) throw new Error('用法：job-dispatch <英文文章ID> [--resend-completed] [--write]；默认只读。');
    const sourceId = Number(rest[0]);
    const path = `cte/dispatch/${sourceId}`;
    const preview = dispatchResult(await request(config, path), sourceId);
    if (!flags.includes('--write')) return JSON.stringify(preview, null, 2);
    if (preview.action === 'reuse') return JSON.stringify(preview, null, 2);
    if (flags.includes('--resend-completed') !== (preview.action === 'resend')) throw new Error('重送已完成任务必须精确使用 --resend-completed --write；其他操作不接受该确认，尚未写入。');
    const result = dispatchResult(await request(config, path, { version: preview.version, translator: 'translator', action: preview.action, job_id: preview.job_id, resend_completed: preview.action === 'resend' }), sourceId, true);
    if (result.action !== preview.action || result.translator_id !== preview.translator_id || result.target_id !== preview.target_id || (preview.action === 'assign' && result.job_id !== preview.job_id) || (preview.action === 'resend' && result.job_id === preview.job_id) || (preview.action !== 'create' && result.previous_job_id !== preview.job_id)) throw new Error('准备操作结果与预检不符；可能部分完成，请人工核查，不自动重试。');
    return JSON.stringify(result, null, 2);
  }
  if (command === 'job-retranslate-diagnose') {
    if (rest.length !== 1 || !/^[1-9]\d*$/.test(rest[0]) || !Number.isSafeInteger(Number(rest[0]))) throw new Error('用法：job-retranslate-diagnose <英文文章ID>；仅支持只读诊断，不接受写入参数。');
    const data = await request(config, `cte/retranslate/diagnostics/posts/${rest[0]}`);
    return JSON.stringify(fieldDiagnostics(data, Number(rest[0])), null, 2);
  }
  if (command === 'job-prepare') {
    const flags = rest.slice(1);
    if (!/^[1-9]\d*$/.test(rest[0] || '') || !Number.isSafeInteger(Number(rest[0])) || new Set(flags).size !== flags.length || flags.some(flag => !['--write', '--recreate-cancelled'].includes(flag))) throw new Error('用法：job-prepare <英文文章ID> [--recreate-cancelled] [--write]；不传 --write 仅预检。');
    const path = `cte/prepare/${rest[0]}`;
    const preview = await request(config, path);
    if (preview.source_id !== Number(rest[0]) || preview.translator !== 'translator' || !Number.isSafeInteger(preview.translator_id) || preview.translator_id < 1 || !['ready', 'existing'].includes(preview.status) || !/^[a-f0-9]{64}$/.test(preview.version) || !['en', 'en-us'].includes(preview.languages?.source) || preview.languages?.target !== 'zh-cn') throw new Error('任务准备预检响应不兼容；尚未发送写入。');
    const cancelled = Object.hasOwn(preview, 'cancelled_job_id');
    if (cancelled && (preview.status !== 'ready' || !Number.isSafeInteger(preview.cancelled_job_id) || preview.cancelled_job_id < 1 || !/^[a-f0-9]{64}$/.test(preview.history_version))) throw new Error('取消历史预检响应不兼容；尚未发送写入。');
    if (!flags.includes('--write') || preview.status === 'existing') return JSON.stringify(preview, null, 2);
    if (cancelled && !flags.includes('--recreate-cancelled')) throw new Error('检测到空白取消历史；重建须显式加入 --recreate-cancelled --write，尚未发送写入。');
    if (!cancelled && flags.includes('--recreate-cancelled')) throw new Error('当前预检没有可重建的取消历史；尚未发送写入，请重新核查。');
    return JSON.stringify(await request(config, path, { version: preview.version, translator: 'translator', ...(cancelled ? { cancelled_job_id: preview.cancelled_job_id } : {}) }), null, 2);
  }
  if (command === 'job-config' && !rest.length) return JSON.stringify(await request(config, 'cte/config'), null, 2);
  if (['job-export', 'job-retranslate-export'].includes(command) && rest.length === 2 && /^[1-9]\d*$/.test(rest[0]) && Number.isSafeInteger(Number(rest[0]))) {
    const replacing = command === 'job-retranslate-export';
    const bundle = await request(config, `cte/${replacing ? 'retranslate/' : ''}posts/${rest[0]}`);
    (replacing ? validateRetranslation : validateJob)(bundle, { translated: false });
    if (bundle.source_id !== Number(rest[0])) throw new Error('返回的任务不属于请求文章。');
    const destination = resolve(rest[1]);
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, `${JSON.stringify(bundle, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
    if (replacing) return `重新翻译包及旧内容备份已读取：${destination}。保留原包，只填写新副本的 translations / approved_unchanged，再执行 job-retranslate-validate / job-retranslate-save --discard-existing --write；不会自动完成任务或发布。`;
    return `CTE 任务已读取：${destination}。Agent 仅填写 translations 和 approved_unchanged，再执行 job-validate / job-save；无需手动导出 XLIFF。`;
  }
  if (command === 'config' && !rest.length) return JSON.stringify(await request(config, 'config'), null, 2);
  if (command === 'export' && rest.length === 3 && ['posts', 'categories'].includes(rest[0]) && /^[1-9]\d*$/.test(rest[1]) && Number.isSafeInteger(Number(rest[1]))) {
    const bundle = await request(config, `${rest[0]}/${rest[1]}`);
    const destination = resolve(rest[2]);
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, `${JSON.stringify(bundle, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
    return `翻译包已导出：${destination}。仅修改 translations，原文和版本字段保持不变。`;
  }
  throw new Error('命令或参数无效，请运行 help。');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(message => console.log(message)).catch(error => {
    console.error(['TypeError', 'SyntaxError'].includes(error.name) ? '配置、JSON 或网络请求无效，请检查输入与连接；未自动重试。' : error.message);
    process.exitCode = 1;
  });
}
