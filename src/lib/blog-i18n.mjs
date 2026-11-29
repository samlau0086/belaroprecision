// 前端 URL 与 WPML 语言代码分开处理，保留站点现有 en-us 配置。
export const blogLocales = ['en-us', 'zh-cn'];
export const normalizeBlogLocale = code => code === 'en' || code === 'en-us' ? 'en-us' : code === 'zh-cn' ? 'zh-cn' : null;
export const htmlLanguage = locale => locale === 'zh-cn' ? 'zh-CN' : 'en-US';
export const blogIndexPath = locale => locale === 'zh-cn' ? '/zh-cn/blog/' : '/blog/';

export function normalizeBlogSlug(value) {
  let slug;
  try { slug = decodeURIComponent(String(value || '')); } catch { throw new Error('文章或分类 slug 编码无效'); }
  if (!/^[\p{L}\p{N}][\p{L}\p{N}_-]*$/u.test(slug)) throw new Error('文章或分类 slug 无效');
  return slug;
}

export function localizedBlogPath(kind, slug, locale = 'en-us') {
  return `${locale === 'zh-cn' ? '/zh-cn' : ''}/${kind}/${encodeURIComponent(normalizeBlogSlug(slug))}/`;
}

// 仅替换系统占位 slug；人工命名不变，关联必须由 WPML ID 确认。
export function resolveBlogSlugs(posts) {
  const resolved = posts.map(post => {
    const match = post.locale === 'zh-cn' && /^translation-([1-9][0-9]*)-zh-cn$/.exec(post.slug);
    if (!match) return post;
    const source = posts.find(item => item.locale === 'en-us' && Number(item.databaseId) === Number(match[1]) &&
      (post.translations || []).some(link => Number(link.databaseId) === Number(item.databaseId)));
    if (!source) return post;
    return { ...post, slug: source.slug, legacySlug: post.slug };
  });
  const paths = new Set();
  for (const post of resolved) {
    for (const slug of [post.slug, ...(post.legacySlug ? [post.legacySlug] : [])]) {
      const path = localizedBlogPath('post', slug, post.locale);
      if (paths.has(path)) throw new Error(`文章 URL 冲突，构建已停止：${path}`);
      paths.add(path);
    }
  }
  return resolved;
}

// 只有本轮构建实际读取到的公开实体，才能成为切换入口或 hreflang。
export function blogAlternates(entity, entities, kind) {
  const selfId = Number(entity.databaseId);
  const linkedIds = new Set((entity.translations || []).map(item => Number(item.databaseId)));
  return entities.filter(item => Number(item.databaseId) === selfId || linkedIds.has(Number(item.databaseId)))
    .map(item => ({ locale: item.locale, href: localizedBlogPath(kind, item.slug, item.locale) }))
    .filter((item, index, all) => blogLocales.includes(item.locale) && all.findIndex(other => other.locale === item.locale) === index);
}

export const blogCopy = {
  'en-us': {
    blog: 'Blog', home: 'Home', article: 'Article', journal: 'The Belaro Precision journal',
    intro: 'Ideas, insights, and a closer look at precision manufacturing.',
    latest: 'Latest articles', all: 'All articles', empty: 'No articles yet.',
    articles: count => `${count} ${count === 1 ? 'article' : 'articles'}`,
    read: 'Read article', filter: 'Filter by category', breadcrumb: 'Breadcrumb',
    description: 'Insights, updates, and practical guides from Belaro Precision.',
    missing: 'This content is not yet available in the other language.',
    language: 'Language', discussion: 'Discussion', comments: 'Comments',
    noComments: 'No comments yet. Start the conversation.', join: 'Join the discussion',
    leave: 'Leave a comment', cancel: 'Cancel reply', name: 'Name', email: 'Email',
    comment: 'Comment', note: 'Your email address will not be published. Comments may be held for moderation.',
    submit: 'Post comment',
  },
  'zh-cn': {
    blog: '博客', home: '首页', article: '文章', journal: 'Belaro Precision 技术博客',
    intro: '分享精密制造的见解、动态与实用指南。',
    latest: '最新文章', all: '全部文章', empty: '暂无已发布的中文文章。',
    articles: count => `${count} 篇文章`,
    read: '阅读文章', filter: '按分类筛选', breadcrumb: '面包屑导航',
    description: 'Belaro Precision 精密制造见解、动态与实用指南。',
    missing: '此内容暂无另一语言的已发布版本。',
    language: '语言', discussion: '交流讨论', comments: '评论',
    noComments: '暂无评论，欢迎参与讨论。', join: '参与讨论',
    leave: '发表评论', cancel: '取消回复', name: '姓名', email: '电子邮箱',
    comment: '评论内容', note: '您的电子邮箱不会公开。评论可能需要审核后展示。',
    submit: '提交评论',
  },
};

