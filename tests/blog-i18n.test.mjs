import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import config from '../astro.config.mjs';
import { normalizeBlogLocale, normalizeBlogSlug, blogAlternates, resolveBlogSlugs } from '../src/lib/blog-i18n.mjs';
import { articlePath, categoryPath, fetchPublishedBlogPosts, fetchBlogPost, fetchBlogPostById, fetchBlogVotes } from '../src/lib/blog.mjs';

const response = data => ({ ok: true, json: async () => ({ data }) });

test('技术 slug 仅按已发布英文 WPML ID 改为可读地址，保留人工命名并拒绝冲突', () => {
  const en = { databaseId: 51, locale: 'en-us', slug: '3-axis-vs-32-vs-5-axis-cnc-machining', translations: [{ databaseId: 107 }] };
  const zh = { databaseId: 107, locale: 'zh-cn', slug: 'translation-51-zh-cn', translations: [{ databaseId: 51 }] };
  const result = resolveBlogSlugs([en, zh]);
  assert.equal(result[1].slug, en.slug);
  assert.equal(result[1].legacySlug, zh.slug);
  assert.equal(zh.slug, 'translation-51-zh-cn');
  assert.equal(blogAlternates(en, result, 'post')[1].href, articlePath(en.slug, 'zh-cn'));
  for (const changed of [{ slug: '人工命名' }, { translations: [] }, { slug: 'translation-52-zh-cn' }]) {
    const post = { ...zh, ...changed };
    assert.equal(resolveBlogSlugs([en, post])[1], post);
  }
  assert.equal(resolveBlogSlugs([zh])[0], zh);
  assert.throws(() => resolveBlogSlugs([en, zh, { databaseId: 108, locale: 'zh-cn', slug: en.slug }]), /URL 冲突/);
});

test('技术旧地址生成 Nginx 301 映射，不进入 Sitemap 或 Markdown', async () => {
  const temporary = await mkdtemp(join(tmpdir(), 'belaro-slug-'));
  const old = '/zh-cn/post/translation-51-zh-cn/';
  const target = '/zh-cn/post/cnc-guide/';
  try {
    for (const path of [old, target]) await mkdir(join(temporary, path), { recursive: true });
    await writeFile(join(temporary, old, 'index.html'), `<html><head><meta name="robots" content="noindex, follow"><meta name="belaro-redirect" content="${target}"></head><body></body></html>`);
    await writeFile(join(temporary, target, 'index.html'), '<html><body><main><h1>加工指南</h1><p>正文</p></main></body></html>');
    await config.integrations[0].hooks['astro:build:done']({ pages: [old, target].map(pathname => ({ pathname })), dir: pathToFileURL(`${temporary}/`) });
    const redirects = JSON.parse(await readFile(join(temporary, '_agent-markdown/blog-redirects.json'), 'utf8'));
    assert.deepEqual(redirects, [old, old.slice(0, -1), `${old}index.html`].map(alias => ({ alias, target })));
    assert.match(await readFile(join(temporary, '_agent-markdown/agent-markdown.conf'), 'utf8'), /map \$uri \$blog_redirect_uri/);
    const sitemap = await readFile(join(temporary, 'sitemap.xml'), 'utf8');
    assert.doesNotMatch(sitemap, /translation-51/);
    assert.match(sitemap, /cnc-guide/);
    await assert.rejects(readFile(join(temporary, '_agent-markdown/0.md')));
    assert.match(await readFile(join(temporary, '_agent-markdown/1.md'), 'utf8'), /加工指南/);
  } finally { await rm(temporary, { recursive: true, force: true }); }
});

test('空中文列表 noindex，不加入 Sitemap 或 Markdown 路由', async () => {
  const temporary = await mkdtemp(join(tmpdir(), 'belaro-i18n-sitemap-'));
  try {
    await mkdir(join(temporary, 'blog'), { recursive: true });
    await mkdir(join(temporary, 'zh-cn/blog'), { recursive: true });
    await writeFile(join(temporary, 'blog/index.html'), '<html><head></head><body><main><h1>Blog</h1></main></body></html>');
    await writeFile(join(temporary, 'zh-cn/blog/index.html'), '<html><head><meta name="robots" content="noindex, follow"></head><body><main><h1>博客</h1></main></body></html>');
    await config.integrations[0].hooks['astro:build:done']({ pages: [{ pathname: 'blog/' }, { pathname: 'zh-cn/blog/' }], dir: pathToFileURL(`${temporary}/`) });
    const sitemap = await readFile(join(temporary, 'sitemap.xml'), 'utf8');
    assert.match(sitemap, /https:\/\/belaroprecision.com\/blog\//);
    assert.doesNotMatch(sitemap, /zh-cn/);
    assert.doesNotMatch(await readFile(join(temporary, '_agent-markdown/agent-markdown.conf'), 'utf8'), /zh-cn/);
  } finally { await rm(temporary, { recursive: true, force: true }); }
});

test('旧英文查询入口不展示中文文章或草稿', async () => {
  for (const post of [{ status: 'publish', language: { code: 'zh-cn' } }, { status: 'draft', language: { code: 'en-us' } }]) {
    assert.equal(await fetchBlogPost('', 'guide', '', async () => response({ post })), null);
  }
});

test('保留 en-us，中文 slug 解码一次并安全编码 URL', () => {
  assert.equal(normalizeBlogLocale('en-us'), 'en-us');
  assert.equal(normalizeBlogLocale('en'), 'en-us');
  assert.equal(normalizeBlogLocale('fr'), null);
  assert.equal(articlePath('guide'), '/post/guide/');
  assert.equal(articlePath('%E6%8C%87%E5%8D%97', 'zh-cn'), '/zh-cn/post/%E6%8C%87%E5%8D%97/');
  assert.equal(categoryPath('工程', 'zh-cn'), '/zh-cn/category/%E5%B7%A5%E7%A8%8B/');
  for (const slug of ['../bad', '%2f', '%ZZ', 'a?b', '%252f']) assert.throws(() => normalizeBlogSlug(slug));
});

test('仅按 WPML ID 关联已枚举的发布实体，不猜测同名 slug', () => {
  const en = { databaseId: 1, slug: 'guide', locale: 'en-us', translations: [{ databaseId: 2 }, { databaseId: 99 }] };
  const zh = { databaseId: 2, slug: '中文指南', locale: 'zh-cn', translations: [{ databaseId: 1 }] };
  const unrelated = { databaseId: 3, slug: 'guide', locale: 'zh-cn' };
  const alternates = blogAlternates(en, [en, zh, unrelated], 'post');
  assert.equal(alternates.length, 2);
  assert.equal(alternates[1].href, articlePath('中文指南', 'zh-cn'));
  assert.deepEqual(blogAlternates(en, [en, unrelated], 'post'), [{ locale: 'en-us', href: '/post/guide/' }]);
  assert.equal(blogAlternates(zh, [en, zh], 'post')[0].href, '/post/guide/');
});

test('中文分页始终携带语言参数，过滤异语言分类，拒绝草稿和语言回退', async () => {
  const makePost = (status = 'publish', code = 'zh-cn') => ({ databaseId: 2, slug: '指南', status, language: { code }, categories: { nodes: [
    { databaseId: 3, slug: '分类', language: { code: 'zh-cn' } },
    { databaseId: 4, slug: 'english', language: { code: 'en-us' } },
  ] } });
  let calls = 0;
  const posts = await fetchPublishedBlogPosts('', async (_, init) => {
    const { variables } = JSON.parse(init.body);
    assert.equal(variables.language, 'zh-cn');
    assert.equal(variables.after, calls ? 'next' : null);
    calls++;
    return response({ posts: { nodes: [makePost()], pageInfo: { hasNextPage: calls === 1, endCursor: 'next' } } });
  }, 'zh-cn');
  assert.equal(posts.length, 2);
  assert.equal(posts[0].categories.nodes.length, 1);
  for (const post of [makePost('draft'), makePost('publish', 'en-us')]) {
    await assert.rejects(fetchPublishedBlogPosts('', async () => response({ posts: { nodes: [post], pageInfo: {} } }), 'zh-cn'), /语言不符或非公开/);
  }
  await assert.rejects(fetchPublishedBlogPosts('', async () => response({}), 'fr'), /不支持/);
});

test('评论和投票按文章 ID 请求，详情拒绝 ID、语言或状态不匹配', async () => {
  const post = { databaseId: 101, language: { code: 'zh-cn' }, status: 'publish', comments: { nodes: [] } };
  const result = await fetchBlogPostById('', 101, 'zh-cn', async (_, init) => {
    const { query, variables } = JSON.parse(init.body);
    assert.match(query, /idType: DATABASE_ID/);
    assert.equal(variables.slug, '101');
    return response({ post });
  });
  assert.deepEqual(result.comments, []);
  for (const changed of [{ databaseId: 102 }, { language: { code: 'en-us' } }, { status: 'draft' }]) {
    await assert.rejects(fetchBlogPostById('', 101, 'zh-cn', async () => response({ post: { ...post, ...changed } })), /语言或公开状态/);
  }
  await fetchBlogVotes('', 'same-slug', 'visitor', async (_, init) => {
    const { query, variables } = JSON.parse(init.body);
    assert.match(query, /idType: DATABASE_ID/);
    assert.equal(variables.slug, '101');
    return response({ post: { belaroCommentVotes: [] } });
  }, 101);
});
