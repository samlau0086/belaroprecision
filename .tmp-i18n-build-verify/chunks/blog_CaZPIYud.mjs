import { b as createAstro, c as createComponent, m as maybeRenderHead, e as addAttribute, a as renderTemplate } from './astro/server_tSfdpAfE.mjs';
import 'piccolore';
import 'clsx';
/* empty css                          */

// 前端 URL 与 WPML 语言代码分开处理，保留站点现有 en-us 配置。
const blogLocales = ['en-us', 'zh-cn'];
const normalizeBlogLocale = code => code === 'en' || code === 'en-us' ? 'en-us' : code === 'zh-cn' ? 'zh-cn' : null;
const htmlLanguage = locale => locale === 'zh-cn' ? 'zh-CN' : 'en-US';
const blogIndexPath = locale => locale === 'zh-cn' ? '/zh-cn/blog/' : '/blog/';

function normalizeBlogSlug(value) {
  let slug;
  try { slug = decodeURIComponent(String(value || '')); } catch { throw new Error('文章或分类 slug 编码无效'); }
  if (!/^[\p{L}\p{N}][\p{L}\p{N}_-]*$/u.test(slug)) throw new Error('文章或分类 slug 无效');
  return slug;
}

function localizedBlogPath(kind, slug, locale = 'en-us') {
  return `${locale === 'zh-cn' ? '/zh-cn' : ''}/${kind}/${encodeURIComponent(normalizeBlogSlug(slug))}/`;
}

// 仅替换系统占位 slug；人工命名不变，关联必须由 WPML ID 确认。
function resolveBlogSlugs(posts) {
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
function blogAlternates(entity, entities, kind) {
  const selfId = Number(entity.databaseId);
  const linkedIds = new Set((entity.translations || []).map(item => Number(item.databaseId)));
  return entities.filter(item => Number(item.databaseId) === selfId || linkedIds.has(Number(item.databaseId)))
    .map(item => ({ locale: item.locale, href: localizedBlogPath(kind, item.slug, item.locale) }))
    .filter((item, index, all) => blogLocales.includes(item.locale) && all.findIndex(other => other.locale === item.locale) === index);
}

const blogCopy = {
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

const $$Astro = createAstro("https://belaroprecision.com");
const $$BlogLanguageSwitch = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$BlogLanguageSwitch;
  const { locale = "en-us", alternates = [] } = Astro2.props;
  const copy = blogCopy[locale];
  const missing = alternates.length < 2;
  return renderTemplate`${maybeRenderHead()}<nav class="blog-languages"${addAttribute(copy.language, "aria-label")} data-astro-cid-6fntfkqn> ${["en-us", "zh-cn"].map((code) => {
    const alternate = alternates.find((item) => item.locale === code);
    const label = code === "zh-cn" ? "\u7B80\u4F53\u4E2D\u6587" : "English";
    return alternate ? renderTemplate`<a${addAttribute(alternate.href, "href")}${addAttribute(code === "zh-cn" ? "zh-CN" : "en-US", "lang")}${addAttribute(locale === code ? "page" : void 0, "aria-current")} data-astro-cid-6fntfkqn>${label}</a>` : renderTemplate`<span aria-disabled="true" data-astro-cid-6fntfkqn>${label}</span>`;
  })} ${missing && renderTemplate`<small data-astro-cid-6fntfkqn>${copy.missing}</small>`} </nav> `;
}, "C:/Users/samla/Documents/belaroprecision/src/components/BlogLanguageSwitch.astro", void 0);

const articleContentFields = `
  articleContent {
    contentBlocks {
      __typename
      ... on ArticleContentContentBlocksHeroLayout {
        label heading text description minHeight width
        backgroundImage { node { sourceUrl altText } }
        link { url title target }
        secondaryLink { url title target }
      }
      ... on ArticleContentContentBlocksRichTextLayout { content width }
      ... on ArticleContentContentBlocksHeadingLayout { text level width }
      ... on ArticleContentContentBlocksImageLayout { image { node { sourceUrl altText } } caption width }
      ... on ArticleContentContentBlocksMediaTextLayout { heading content width image { node { sourceUrl altText } } imagePosition }
      ... on ArticleContentContentBlocksCalloutLayout { variant content attribution width }
      ... on ArticleContentContentBlocksSpecTableLayout { heading width rows { label value } }
      ... on ArticleContentContentBlocksCallToActionLayout { heading description width link { url title target } }
      ... on ArticleContentContentBlocksFixedBackgroundLayout {
        heading description buttonType buttonLabel link { url title target }
        document { node { mediaItemUrl } }
        backgroundImage { node { sourceUrl altText } }
        minHeight width
      }
    }
  }
`;

function articlePath(slug, locale = 'en-us') {
  return localizedBlogPath('post', slug, locale);
}

function categoryPath(slug, locale = 'en-us') {
  return localizedBlogPath('category', slug, locale);
}

function articleBreadcrumbCategory(categories) {
  const sorted = (Array.isArray(categories) ? categories : [])
    .filter(category => typeof category?.name === 'string' && category.name.trim() && typeof category.slug === 'string' && category.slug.trim())
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }) || a.slug.localeCompare(b.slug, 'en'));
  const first = sorted[0];
  return first && first.name.trim().toLowerCase() !== 'uncategorized' && first.slug.toLowerCase() !== 'uncategorized' ? first : null;
}

function blogCategories(posts) {
  return [...new Map(posts.flatMap(post => post.categories?.nodes || []).filter(category => category.slug).map(category => [category.databaseId, category])).values()];
}

async function fetchPublishedBlogPosts(endpoint, fetchImpl = fetch, locale = 'en-us') {
  if (!['en-us', 'zh-cn'].includes(locale)) throw new Error('不支持的 Blog 语言');
  const posts = [];
  let after = null;
  do {
    const data = await requestGraphQL(endpoint, `
      query BlogStaticPosts($after: String, $language: String!) {
        posts(first: 100, after: $after, where: { status: PUBLISH, language: $language }) {
          nodes {
            databaseId slug title content excerpt date modified status
            language { code }
            translations { databaseId }
            featuredImage { node { sourceUrl altText } }
            categories { nodes { databaseId name slug language { code } translations { databaseId } } }
            ${articleContentFields}
          }
          pageInfo { hasNextPage endCursor }
        }
      }
    `, { after, language: locale }, fetchImpl);
    if (!Array.isArray(data?.posts?.nodes) || !data.posts.pageInfo) throw new Error('WordPress article routes are incomplete');
    for (const post of data.posts.nodes) {
      if (normalizeBlogLocale(post.language?.code) !== locale || post.status?.toLowerCase() !== 'publish') {
        throw new Error('WordPress 返回了语言不符或非公开文章，构建已停止');
      }
      const categories = (post.categories?.nodes || [])
        .filter(item => normalizeBlogLocale(item.language?.code) === locale)
        .map(item => ({ ...item, slug: normalizeBlogSlug(item.slug), locale }));
      posts.push({ ...post, slug: normalizeBlogSlug(post.slug), locale, categories: { nodes: categories } });
    }
    if (!data.posts.pageInfo.hasNextPage) break;
    const next = data.posts.pageInfo.endCursor;
    if (!next || next === after) throw new Error('WordPress article pagination did not advance');
    after = next;
  } while (true);
  return posts;
}

async function requestGraphQL(endpoint, query, variables, fetchImpl, token = '') {
  const response = await fetchImpl(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { 'X-Turnstile-Token': token } : {}) },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`WordPress returned HTTP ${response.status}`);
  const result = await response.json();
  if (result.errors?.length) {
    const message = result.errors.map(error => error?.message).filter(Boolean).join(' ');
    throw new Error(`WordPress GraphQL query failed${message ? `: ${message}` : ''}`);
  }
  return result.data;
}

function plainText(value = '') {
  return String(value).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#039;|&apos;/gi, "'").replace(/\s+/g, ' ').trim();
}

// 同一次静态构建共享两种语言的快照，失败时不缓存错误或回退为混合语言。
const catalogCache = new Map();
function fetchBlogCatalog(endpoint) {
  if (!catalogCache.has(endpoint)) {
    const promise = Promise.all([
      fetchPublishedBlogPosts(endpoint, fetch, 'en-us'),
      fetchPublishedBlogPosts(endpoint, fetch, 'zh-cn'),
    ]).then(groups => resolveBlogSlugs(groups.flat()));
    catalogCache.set(endpoint, promise);
    promise.catch(() => catalogCache.delete(endpoint));
  }
  return catalogCache.get(endpoint);
}

export { $$BlogLanguageSwitch as $, blogCopy as a, blogCategories as b, blogIndexPath as c, categoryPath as d, articlePath as e, articleBreadcrumbCategory as f, fetchBlogCatalog as g, htmlLanguage as h, blogLocales as i, blogAlternates as j, localizedBlogPath as l, normalizeBlogSlug as n, plainText as p };
