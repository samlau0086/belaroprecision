// CTE 任务包与旧的文章 JSON 包隔离，禁止用旧 save 写入。
export function validateJob(bundle, { translated = true } = {}) {
  if (!bundle || bundle.kind !== 'cte-job' || !['source_id', 'job_id'].every(key => Number.isSafeInteger(bundle[key]) && bundle[key] > 0)
    || !Number.isSafeInteger(bundle.target_id) || bundle.target_id < 0 || !/^[a-f0-9]{64}$/.test(bundle.version ?? '')
    || !['en', 'en-us'].includes(bundle.languages?.source) || !bundle.languages?.target || bundle.languages?.frontend_locale !== 'zh-CN') {
    throw new Error('CTE 任务包身份、语言或版本无效。');
  }
  const { fields, translations: values, approved_unchanged: approved = [] } = bundle;
  if (!Array.isArray(fields) || !fields.length || !values || Array.isArray(values) || typeof values !== 'object'
    || !Array.isArray(approved) || approved.some(id => typeof id !== 'string')) throw new Error('CTE 任务字段无效。');
  if (fields.some(field => !field || typeof field.id !== 'string' || !field.id || !Number.isSafeInteger(field.tid) || field.tid < 1
    || field.format !== 'base64' || typeof field.source !== 'string')) throw new Error('CTE 字段结构或编码不兼容。');
  const ids = fields.map(field => field.id);
  if (new Set(ids).size !== ids.length || new Set(fields.map(field => field.tid)).size !== fields.length
    || Object.keys(values).length !== ids.length || approved.some(id => !ids.includes(id))) throw new Error('CTE 字段缺失、重复或包含额外审核项。');
  for (const field of fields) {
    if (!Object.hasOwn(values, field.id) || typeof values[field.id] !== 'string') throw new Error('CTE 译文字段缺失。');
    const value = values[field.id];
    if (!translated) {
      if (value !== '') throw new Error('导出的任务已有译文，禁止覆盖。');
      continue;
    }
    if ((field.source !== '' && !value.trim()) || (value === field.source && !approved.includes(field.id))) throw new Error(`字段 ${field.id} 为空或未翻译；保留原文须显式审核。`);
    for (const pattern of [/[-+±]?\d+(?:\.\d+)?/gu, /<[^>]*>/gu, /https?:\/\/[^\s<>"']+/gu, /\[[^\]]*\]/gu]) {
      if (JSON.stringify(field.source.match(pattern) ?? []) !== JSON.stringify(value.match(pattern) ?? [])) throw new Error(`字段 ${field.id} 改变了数字、HTML、URL 或短代码。`);
    }
    if (/^(?:https?:\/\/|\/|#)\S*$/u.test(field.source.trim()) && value !== field.source) throw new Error(`字段 ${field.id} 的链接或路径必须原样保留。`);
  }
  return { job_id: bundle.job_id, version: bundle.version, translations: values, approved_unchanged: approved };
}

// 重译包含有不可更改的旧内容备份；普通 job-save 不接受此 kind。
export function validateRetranslation(bundle, options) {
  if (bundle?.kind !== 'cte-retranslation' || typeof bundle.backup !== 'string' || !/^[a-f0-9]{64}$/.test(bundle.backup_version ?? '')) throw new Error('重新翻译包缺少旧内容备份或版本。');
  const backup = JSON.parse(bundle.backup);
  if (!backup || backup.source_id !== bundle.source_id || backup.target_id !== bundle.target_id || backup.job_id !== bundle.job_id
    || !backup.source?.post || !backup.source.meta || !backup.job || !Array.isArray(backup.job.elements)
    || backup.job.job_id != bundle.job_id || backup.job.original_doc_id != bundle.source_id
    || (bundle.target_id > 0 ? !backup.target?.post || !backup.target.meta : backup.target !== null)) throw new Error('重新翻译备份身份或结构无效。');
  return { ...validateJob({ ...bundle, kind: 'cte-job' }, options), backup: bundle.backup, backup_version: bundle.backup_version };
}
