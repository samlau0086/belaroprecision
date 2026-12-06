import { g as gravityForms } from './Footer_eqBceQOO.mjs';
import { g as fetchBlogCatalog, i as blogLocales, c as blogIndexPath, b as blogCategories, j as blogAlternates, l as localizedBlogPath } from './blog_CaZPIYud.mjs';

async function blogPageProps(locale) {
  const allPosts = await fetchBlogCatalog(gravityForms.graphqlUrl);
  return {
    posts: allPosts.filter((post) => post.locale === locale),
    allPosts,
    alternates: blogLocales.filter((code) => allPosts.some((post) => post.locale === code)).map((code) => ({ locale: code, href: blogIndexPath(code) }))
  };
}
async function blogStaticPaths(locale, kind) {
  const { posts, allPosts } = await blogPageProps(locale);
  const categories = blogCategories(posts);
  const entities = kind === "post" ? allPosts : blogCategories(allPosts);
  const paths = (kind === "post" ? posts : categories).map((entity) => ({
    params: { slug: entity.slug },
    props: {
      ...kind === "post" ? { post: entity } : { posts, categories, category: entity },
      locale,
      alternates: blogAlternates(entity, entities, kind),
      redirectTo: void 0
    }
  }));
  if (kind === "post") {
    for (const post of posts.filter((post2) => post2.legacySlug)) {
      paths.push({ params: { slug: post.legacySlug }, props: {
        post,
        locale,
        alternates: [],
        redirectTo: localizedBlogPath("post", post.slug, locale)
      } });
    }
  }
  return paths;
}

export { blogPageProps as a, blogStaticPaths as b };
