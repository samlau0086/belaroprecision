import { b as createAstro, c as createComponent, r as renderComponent, a as renderTemplate } from '../../../chunks/astro/server_tSfdpAfE.mjs';
import 'piccolore';
import { $ as $$BlogListing } from '../../../chunks/BlogListing_oZMQ1N0E.mjs';
import { b as blogStaticPaths } from '../../../chunks/blog-routes_Cqr3jYms.mjs';
export { renderers } from '../../../renderers.mjs';

const $$Astro = createAstro("https://belaroprecision.com");
async function getStaticPaths() {
  return blogStaticPaths("zh-cn", "category");
}
const $$slug = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$slug;
  return renderTemplate`${renderComponent($$result, "BlogListing", $$BlogListing, { ...Astro2.props })}`;
}, "C:/Users/samla/Documents/belaroprecision/src/pages/zh-cn/category/[slug].astro", void 0);

const $$file = "C:/Users/samla/Documents/belaroprecision/src/pages/zh-cn/category/[slug].astro";
const $$url = "/zh-cn/category/[slug]";

const _page = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
	__proto__: null,
	default: $$slug,
	file: $$file,
	getStaticPaths,
	url: $$url
}, Symbol.toStringTag, { value: 'Module' }));

const page = () => _page;

export { page };
