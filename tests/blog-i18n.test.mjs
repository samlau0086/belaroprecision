import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import config from '../astro.config.mjs';
import { normalizeBlogLocale, normalizeBlogSlug, blogAlternates } from '../src/lib/blog-i18n.mjs';
import { articlePath, categoryPath, fetchPublishedBlogPosts, fetchBlogPost, fetchBlogPostById, fetchBlogVotes } from '../src/lib/blog.mjs';

const response = data => ({ ok: true, json: async () => ({ data }) });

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
