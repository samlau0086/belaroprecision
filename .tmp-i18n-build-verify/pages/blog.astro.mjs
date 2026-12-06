import { c as createComponent, r as renderComponent, a as renderTemplate } from '../chunks/astro/server_tSfdpAfE.mjs';
import 'piccolore';
import { $ as $$BlogListing } from '../chunks/BlogListing_oZMQ1N0E.mjs';
import { a as blogPageProps } from '../chunks/blog-routes_Cqr3jYms.mjs';
import { b as blogCategories } from '../chunks/blog_CaZPIYud.mjs';
export { renderers } from '../renderers.mjs';

const $$Index = createComponent(async ($$result, $$props, $$slots) => {
  const { posts, alternates } = await blogPageProps("en-us");
  return renderTemplate`${renderComponent($$result, "BlogListing", $$BlogListing, { "posts": posts, "categories": blogCategories(posts), "locale": "en-us", "alternates": alternates })}`;
}, "C:/Users/samla/Documents/belaroprecision/src/pages/blog/index.astro", void 0);

const $$file = "C:/Users/samla/Documents/belaroprecision/src/pages/blog/index.astro";
const $$url = "/blog";

const _page = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
	__proto__: null,
	default: $$Index,
	file: $$file,
	url: $$url
}, Symbol.toStringTag, { value: 'Module' }));

const page = () => _page;

export { page };
