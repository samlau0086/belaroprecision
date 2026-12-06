import { b as createAstro, c as createComponent, r as renderComponent, d as renderScript, a as renderTemplate } from '../../../chunks/astro/server_tSfdpAfE.mjs';
import 'piccolore';
import { $ as $$BlogArticle } from '../../../chunks/BlogArticle_BjA--yws.mjs';
import { b as blogStaticPaths } from '../../../chunks/blog-routes_Cqr3jYms.mjs';
export { renderers } from '../../../renderers.mjs';

const $$Astro = createAstro("https://belaroprecision.com");
async function getStaticPaths() {
  return blogStaticPaths("en-us", "post");
}
const $$slug = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$slug;
  return renderTemplate`${renderComponent($$result, "BlogArticle", $$BlogArticle, { ...Astro2.props })} ${renderScript($$result, "C:/Users/samla/Documents/belaroprecision/src/pages/blog/article/[slug].astro?astro&type=script&index=0&lang.ts")}`;
}, "C:/Users/samla/Documents/belaroprecision/src/pages/blog/article/[slug].astro", void 0);

const $$file = "C:/Users/samla/Documents/belaroprecision/src/pages/blog/article/[slug].astro";
const $$url = "/blog/article/[slug]";

const _page = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
  __proto__: null,
  default: $$slug,
  file: $$file,
  getStaticPaths,
  url: $$url
}, Symbol.toStringTag, { value: 'Module' }));

const page = () => _page;

export { page };
