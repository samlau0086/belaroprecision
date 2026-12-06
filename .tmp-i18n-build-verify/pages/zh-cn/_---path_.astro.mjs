import { b as createAstro, c as createComponent, r as renderComponent, a as renderTemplate } from '../../chunks/astro/server_tSfdpAfE.mjs';
import 'piccolore';
import { $ as $$Index$h } from '../../chunks/index_KJ2bWyDY.mjs';
import { $ as $$Index$g } from '../../chunks/index_BiNyP-0l.mjs';
import { $ as $$Index$f } from '../../chunks/index_CCoM2Ice.mjs';
import { $ as $$Index$e } from '../../chunks/index_B6Z1xRVE.mjs';
import { $ as $$Index$d } from '../../chunks/index_wWPDfDho.mjs';
import { $ as $$Index$c } from '../../chunks/index_CHfDnC8y.mjs';
import { $ as $$Index$b } from '../../chunks/index_By6uE0f1.mjs';
import { $ as $$Index$a } from '../../chunks/index_RUl506A7.mjs';
import { $ as $$Index$9 } from '../../chunks/index_CsnhL-6y.mjs';
import { $ as $$Index$8 } from '../../chunks/index_DcF6zLXV.mjs';
import { $ as $$Index$7 } from '../../chunks/index_kJuayuoM.mjs';
import { $ as $$Index$5 } from '../../chunks/index_xOnr4yZN.mjs';
import { $ as $$Index$4 } from '../../chunks/index_BniJuqwb.mjs';
import { $ as $$Index$3 } from '../../chunks/index_BMbQNB9N.mjs';
import { $ as $$Index$2 } from '../../chunks/index_CD8s86h3.mjs';
import { $ as $$Index$1 } from '../../chunks/index_YVTKHUv6.mjs';
import { $ as $$Index$6 } from '../../chunks/index_CLqDMeth.mjs';
import { $ as $$Index } from '../../chunks/index_DSHr7_Gb.mjs';
import { $ as $$MaterialPage } from '../../chunks/MaterialPage_BLM-NIfZ.mjs';
import { s as siteBusinessPaths, m as materialPages } from '../../chunks/Footer_eqBceQOO.mjs';
export { renderers } from '../../renderers.mjs';

const $$Astro = createAstro("https://belaroprecision.com");
function getStaticPaths() {
  return siteBusinessPaths.slice(1).map((route) => {
    const path = route.replace(/^\//, "").replace(/\/$/, "");
    const material = materialPages.find((item) => path === `materials/${item.slug}`);
    return { params: { path }, props: { path, material } };
  });
}
const $$ = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$;
  const staticPages = {
    "about": $$Index$h,
    "contact": $$Index$g,
    "cookie-policy": $$Index$f,
    "industries": $$Index$e,
    "machined-parts": $$Index$d,
    "materials/aluminum-cnc-machining": $$Index$c,
    "materials/brass-cnc-machining": $$Index$b,
    "materials/carbon-alloy-steel-cnc-machining": $$Index$a,
    "materials/stainless-steel-cnc-machining": $$Index$9,
    "privacy-policy": $$Index$8,
    "quality": $$Index$7,
    "services": $$Index$6,
    "services/cnc-machining": $$Index$5,
    "services/cnc-milling": $$Index$4,
    "services/cnc-turning": $$Index$3,
    "services/production": $$Index$2,
    "services/secondary-processes": $$Index$1,
    "terms-of-use": $$Index
  };
  const { path, material } = Astro2.props;
  const Page = staticPages[path];
  return renderTemplate`${Page ? renderTemplate`${renderComponent($$result, "Page", Page, {})}` : renderTemplate`${renderComponent($$result, "MaterialPage", $$MaterialPage, { "material": material })}`}`;
}, "C:/Users/samla/Documents/belaroprecision/src/pages/zh-cn/[...path].astro", void 0);

const $$file = "C:/Users/samla/Documents/belaroprecision/src/pages/zh-cn/[...path].astro";
const $$url = "/zh-cn/[...path]";

const _page = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
  __proto__: null,
  default: $$,
  file: $$file,
  getStaticPaths,
  url: $$url
}, Symbol.toStringTag, { value: 'Module' }));

const page = () => _page;

export { page };
