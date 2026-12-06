import { b as createAstro, c as createComponent, r as renderComponent, a as renderTemplate, m as maybeRenderHead, e as addAttribute, g as renderSlot } from './astro/server_tSfdpAfE.mjs';
import 'piccolore';
import { $ as $$BaseLayout, c as site, a as $$Header, b as $$Footer } from './Footer_eqBceQOO.mjs';
/* empty css                         */

const $$Astro = createAstro("https://belaroprecision.com");
const $$LegalLayout = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$LegalLayout;
  const { title, description, updated = "2026-11-05", updatedLabel = "November 5, 2026" } = Astro2.props;
  const policies = [
    { href: "/privacy-policy/", title: "Privacy Policy" },
    { href: "/cookie-policy/", title: "Cookie Policy" },
    { href: "/terms-of-use/", title: "Terms of Use" }
  ];
  return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, { "title": title, "description": description, "data-astro-cid-dpidqgiz": true }, { "default": ($$result2) => renderTemplate` ${renderComponent($$result2, "Header", $$Header, { "data-astro-cid-dpidqgiz": true })} ${maybeRenderHead()}<main data-astro-cid-dpidqgiz> <section class="page-hero page-hero-compact" data-astro-cid-dpidqgiz><div class="container" data-astro-cid-dpidqgiz> <span class="eyebrow eyebrow-light" data-astro-cid-dpidqgiz>BELARO PRECISION / WEBSITE INFORMATION</span> <h1 data-astro-cid-dpidqgiz>${title}</h1><p data-astro-cid-dpidqgiz>${description}</p><p class="updated" data-astro-cid-dpidqgiz>Last updated: <time${addAttribute(updated, "datetime")} data-astro-cid-dpidqgiz>${updatedLabel}</time></p> </div></section> <section class="section" data-astro-cid-dpidqgiz><div class="container legal-grid" data-astro-cid-dpidqgiz> <aside data-astro-cid-dpidqgiz><nav aria-label="Website policies" data-astro-cid-dpidqgiz>${policies.map((policy) => renderTemplate`<a${addAttribute(policy.href, "href")}${addAttribute(Astro2.url.pathname === policy.href ? "page" : void 0, "aria-current")} data-astro-cid-dpidqgiz>${policy.title}<span aria-hidden="true" data-astro-cid-dpidqgiz>→</span></a>`)}</nav><div class="legal-contact" data-astro-cid-dpidqgiz><h2 data-astro-cid-dpidqgiz>Questions?</h2><p data-astro-cid-dpidqgiz>Contact Belaro Precision about this notice or your enquiry.</p><a${addAttribute(`mailto:${site.email}`, "href")} data-astro-cid-dpidqgiz>${site.email}</a><a href="/contact/" data-astro-cid-dpidqgiz>Contact us →</a></div></aside> <article class="legal-content" data-astro-cid-dpidqgiz>${renderSlot($$result2, $$slots["default"])}</article> </div></section> </main>${renderComponent($$result2, "Footer", $$Footer, { "data-astro-cid-dpidqgiz": true })} ` })} `;
}, "C:/Users/samla/Documents/belaroprecision/src/layouts/LegalLayout.astro", void 0);

export { $$LegalLayout as $ };
