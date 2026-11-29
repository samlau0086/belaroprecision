import { gravityForms } from '../config';
import { fetchBlogCatalog, blogCategories } from './blog.mjs';
import { blogAlternates, blogIndexPath, blogLocales, localizedBlogPath } from './blog-i18n.mjs';

export async function blogPageProps(locale: string) {
  const allPosts = await fetchBlogCatalog(gravityForms.graphqlUrl);
  return { posts: allPosts.filter(post => post.locale === locale), allPosts,
    alternates: blogLocales.filter(code => allPosts.some(post => post.locale === code)).map(code => ({ locale: code, href: blogIndexPath(code) })),
  };
}

export async function blogStaticPaths(locale: string, kind: 'post' | 'category') {
  const { posts, allPosts } = await blogPageProps(locale);
  const categories = blogCategories(posts);
  const entities = kind === 'post' ? allPosts : blogCategories(allPosts);
  const paths = (kind === 'post' ? posts : categories).map(entity => ({
    params: { slug: entity.slug },
    props: {
      ...(kind === 'post' ? { post: entity } : { posts, categories, category: entity }),
      locale, alternates: blogAlternates(entity, entities, kind),
      redirectTo: undefined as string | undefined,
    },
  }));
  if (kind === 'post') {
    for (const post of posts.filter(post => post.legacySlug)) {
      paths.push({ params: { slug: post.legacySlug }, props: {
        post, locale, alternates: [], redirectTo: localizedBlogPath('post', post.slug, locale),
      } });
    }
  }
  return paths;
}

