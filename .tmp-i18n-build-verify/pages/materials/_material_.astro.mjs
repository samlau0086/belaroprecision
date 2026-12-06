import { b as createAstro, c as createComponent, r as renderComponent, a as renderTemplate } from '../../chunks/astro/server_tSfdpAfE.mjs';
import 'piccolore';
import { $ as $$MaterialPage } from '../../chunks/MaterialPage_BLM-NIfZ.mjs';
import { m as materialPages } from '../../chunks/Footer_eqBceQOO.mjs';
export { renderers } from '../../renderers.mjs';

const $$Astro = createAstro("https://belaroprecision.com");
function getStaticPaths() {
  return materialPages.map((material) => ({ params: { material: material.slug }, props: { material } }));
}
const $$Index = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$Index;
  const { material } = Astro2.props;
  return renderTemplate`${renderComponent($$result, "MaterialPage", $$MaterialPage, { "material": material })}`;
}, "C:/Users/samla/Documents/belaroprecision/src/pages/materials/[material]/index.astro", void 0);

const $$file = "C:/Users/samla/Documents/belaroprecision/src/pages/materials/[material]/index.astro";
const $$url = "/materials/[material]";

const _page = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
  __proto__: null,
  default: $$Index,
  file: $$file,
  getStaticPaths,
  url: $$url
}, Symbol.toStringTag, { value: 'Module' }));

const page = () => _page;

export { page };
