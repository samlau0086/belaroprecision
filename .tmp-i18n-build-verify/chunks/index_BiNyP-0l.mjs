import { c as createComponent, r as renderComponent, a as renderTemplate, m as maybeRenderHead, e as addAttribute } from './astro/server_tSfdpAfE.mjs';
import 'piccolore';
import { $ as $$BaseLayout, a as $$Header, c as site, b as $$Footer } from './Footer_eqBceQOO.mjs';
import { $ as $$RfqForm } from './RfqForm_BxnGrDsX.mjs';
import { $ as $$ProcessImage } from './ProcessImage_Cw_mD2e0.mjs';
/* empty css                         */

const $$Index = createComponent(($$result, $$props, $$slots) => {
  const contactDetails = [
    { label: "COMPANY", text: site.legalName, path: "M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18M6 12H4a2 2 0 0 0-2 2v8h20v-6a2 2 0 0 0-2-2h-2M10 6h4M10 10h4M10 14h4M10 22v-4h4v4" },
    { label: "Shenzhen Office", text: site.location, path: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" },
    { label: "Dongguan CNC Factory", text: site.factoryLocation, path: "M2 22V10l7 4V10l7 4V2h4l2 20H2ZM6 18h1M11 18h1M16 18h1" },
    { label: "EMAIL", text: site.email, href: `mailto:${site.email}`, path: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM22 6l-10 7L2 6" },
    { label: "WHATSAPP", text: site.whatsapp, href: site.whatsappUrl, external: true, path: "M21 11.5a9 9 0 0 1-13.3 7.9L3 21l1.6-4.7A9 9 0 1 1 21 11.5ZM8 7.5c0 4.7 3.8 8.5 8.5 8.5l1-2.5-3-1-1 1a8 8 0 0 1-3-3l1-1-1-3-2.5 1Z" },
    { label: "WHAT TO PREPARE", text: "2D drawing, 3D CAD file, material specification, quantity and critical requirements.", path: "M9 3H6a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-3M9 2h6v4H9ZM8 12l2 2 5-5M8 18h8" }
  ];
  return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, { "title": "Request a CNC Machining Quote", "description": "Submit your CNC machining drawings, material, quantity and project requirements to Belaro Precision for review.", "data-astro-cid-ahc3q4vw": true }, { "default": ($$result2) => renderTemplate`${renderComponent($$result2, "Header", $$Header, { "data-astro-cid-ahc3q4vw": true })}${maybeRenderHead()}<main data-astro-cid-ahc3q4vw><section class="page-hero page-hero-compact" data-astro-cid-ahc3q4vw><div class="container" data-astro-cid-ahc3q4vw><span class="eyebrow eyebrow-light" data-astro-cid-ahc3q4vw>REQUEST FOR QUOTATION</span><h1 data-astro-cid-ahc3q4vw>Tell us about<br data-astro-cid-ahc3q4vw><em data-astro-cid-ahc3q4vw>your project.</em></h1><p data-astro-cid-ahc3q4vw>Share your drawing and key requirements. The more detail you provide, the more effectively we can review your enquiry.</p></div></section><section class="section" data-astro-cid-ahc3q4vw><div class="container rfq-layout" data-astro-cid-ahc3q4vw><div class="rfq-intro" data-astro-cid-ahc3q4vw><span class="eyebrow" data-astro-cid-ahc3q4vw>START AN ENQUIRY</span><h2 data-astro-cid-ahc3q4vw>Let’s review your<br data-astro-cid-ahc3q4vw><em data-astro-cid-ahc3q4vw>machining needs.</em></h2><p data-astro-cid-ahc3q4vw>Use the form to tell us what you need manufactured. We may follow up to clarify dimensions, tolerances or material. We will provide an estimated lead time after reviewing your requirements.</p> ${contactDetails.map((detail) => renderTemplate`<div class="contact-detail" data-astro-cid-ahc3q4vw> <span class="contact-label" data-astro-cid-ahc3q4vw> <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" data-astro-cid-ahc3q4vw><path${addAttribute(detail.path, "d")} data-astro-cid-ahc3q4vw></path></svg> ${detail.label} </span> ${detail.href ? renderTemplate`<a${addAttribute(detail.href, "href")}${addAttribute(detail.external ? "_blank" : void 0, "target")}${addAttribute(detail.external ? "noopener noreferrer" : void 0, "rel")} data-astro-cid-ahc3q4vw>${detail.text}</a>` : renderTemplate`<p data-astro-cid-ahc3q4vw>${detail.text}</p>`} </div>`)} <div class="rfq-image" data-astro-cid-ahc3q4vw>${renderComponent($$result2, "ProcessImage", $$ProcessImage, { "name": "contact-rfq", "alt": "Technical and commercial review of a machining drawing and CAD model", "width": 1586, "height": 992, "data-astro-cid-ahc3q4vw": true })}</div><div class="privacy-note" data-astro-cid-ahc3q4vw>Your drawings may contain confidential technical information. Avoid uploading sensitive files until suitable confidentiality arrangements have been agreed.</div></div>${renderComponent($$result2, "RfqForm", $$RfqForm, { "data-astro-cid-ahc3q4vw": true })}</div></section></main>${renderComponent($$result2, "Footer", $$Footer, { "data-astro-cid-ahc3q4vw": true })}` })} `;
}, "C:/Users/samla/Documents/belaroprecision/src/pages/contact/index.astro", void 0);

const $$file = "C:/Users/samla/Documents/belaroprecision/src/pages/contact/index.astro";
const $$url = "/contact";

const _page = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
  __proto__: null,
  default: $$Index,
  file: $$file,
  url: $$url
}, Symbol.toStringTag, { value: 'Module' }));

export { $$Index as $, _page as _ };
