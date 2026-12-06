import { c as createComponent, r as renderComponent, a as renderTemplate } from '../../chunks/astro/server_tSfdpAfE.mjs';
import 'piccolore';
import { $ as $$BlogArticle } from '../../chunks/BlogArticle_BjA--yws.mjs';
export { renderers } from '../../renderers.mjs';

const $$Index = createComponent(($$result, $$props, $$slots) => {
  return renderTemplate`${renderComponent($$result, "BlogArticle", $$BlogArticle, {})}`;
}, "C:/Users/samla/Documents/belaroprecision/src/pages/blog/article/index.astro", void 0);

const $$file = "C:/Users/samla/Documents/belaroprecision/src/pages/blog/article/index.astro";
const $$url = "/blog/article";

const _page = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
	__proto__: null,
	default: $$Index,
	file: $$file,
	url: $$url
}, Symbol.toStringTag, { value: 'Module' }));

const page = () => _page;

export { page };
