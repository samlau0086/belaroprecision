import { b as createAstro, c as createComponent, e as addAttribute, q as renderHead, a as renderTemplate, r as renderComponent } from '../../../chunks/astro/server_tSfdpAfE.mjs';
import 'piccolore';
import { $ as $$BlogArticle } from '../../../chunks/BlogArticle_BjA--yws.mjs';
import { b as blogStaticPaths } from '../../../chunks/blog-routes_Cqr3jYms.mjs';
export { renderers } from '../../../renderers.mjs';

const $$Astro = createAstro("https://belaroprecision.com");
async function getStaticPaths() {
  return blogStaticPaths("zh-cn", "post");
}
const $$slug = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$slug;
  const { redirectTo } = Astro2.props;
  return renderTemplate`${redirectTo ? renderTemplate`<html lang="zh-CN"><head><meta charset="utf-8"><title>文章地址已更新</title><meta name="robots" content="noindex, follow"><meta name="belaro-redirect"${addAttribute(redirectTo, "content")}><meta http-equiv="refresh"${addAttribute(`0;url=${redirectTo}`, "content")}><link rel="canonical"${addAttribute(new URL(redirectTo, Astro2.site).href, "href")}>${renderHead()}</head><body><main><a${addAttribute(redirectTo, "href")}>前往文章新地址</a></main></body></html>` : renderTemplate`${renderComponent($$result, "BlogArticle", $$BlogArticle, { ...Astro2.props })}`}`;
}, "C:/Users/samla/Documents/belaroprecision/src/pages/zh-cn/post/[slug].astro", void 0);

const $$file = "C:/Users/samla/Documents/belaroprecision/src/pages/zh-cn/post/[slug].astro";
const $$url = "/zh-cn/post/[slug]";

const _page = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
  __proto__: null,
  default: $$slug,
  file: $$file,
  getStaticPaths,
  url: $$url
}, Symbol.toStringTag, { value: 'Module' }));

const page = () => _page;

export { page };
