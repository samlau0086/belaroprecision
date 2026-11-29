import { gravityForms } from '../config';
import { fetchBlogCatalog, blogCategories } from './blog.mjs';
import { blogAlternates, blogIndexPath, blogLocales } from './blog-i18n.mjs';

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
  return (kind === 'post' ? posts : categories).map(entity => ({
    params: { slug: entity.slug },
    props: {
      ...(kind === 'post' ? { post: entity } : { posts, categories, category: entity }),
      locale, alternates: blogAlternates(entity, entities, kind),
    },
  }));
}

