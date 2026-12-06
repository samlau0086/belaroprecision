import { c as createComponent, r as renderComponent, a as renderTemplate } from '../chunks/astro/server_tSfdpAfE.mjs';
import 'piccolore';
import { $ as $$Index$1 } from '../chunks/index_OfNw3Ese.mjs';
export { renderers } from '../renderers.mjs';

const $$Index = createComponent(($$result, $$props, $$slots) => {
  return renderTemplate`${renderComponent($$result, "HomePage", $$Index$1, {})}`;
}, "C:/Users/samla/Documents/belaroprecision/src/pages/zh-cn/index.astro", void 0);

const $$file = "C:/Users/samla/Documents/belaroprecision/src/pages/zh-cn/index.astro";
const $$url = "/zh-cn";

const _page = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
	__proto__: null,
	default: $$Index,
	file: $$file,
	url: $$url
}, Symbol.toStringTag, { value: 'Module' }));

const page = () => _page;

export { page };
