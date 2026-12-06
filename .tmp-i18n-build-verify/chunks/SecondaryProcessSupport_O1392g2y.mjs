import { b as createAstro, c as createComponent, m as maybeRenderHead, e as addAttribute, r as renderComponent, a as renderTemplate } from './astro/server_tSfdpAfE.mjs';
import 'piccolore';
import { $ as $$ProcessImage } from './ProcessImage_Cw_mD2e0.mjs';
/* empty css                         */

const $$Astro = createAstro("https://belaroprecision.com");
const $$SecondaryProcessSupport = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$SecondaryProcessSupport;
  const {
    soft = false,
    eyebrow = "BEYOND MACHINING",
    title = "Secondary processes coordinated around your part",
    text = "Based in Shenzhen, Belaro Precision can coordinate selected post-machining processes through its supplier network in Dongguan and Shenzhen. The required route, specification and inspection scope are confirmed for each project.",
    imageName,
    imageAlt = "Secondary process support for a machined component"
  } = Astro2.props;
  return renderTemplate`${maybeRenderHead()}<section${addAttribute(["section", { "section-soft": soft }], "class:list")} data-astro-cid-bb74zea7> <div class="container secondary-support" data-astro-cid-bb74zea7> <div class="secondary-intro" data-astro-cid-bb74zea7> <div data-astro-cid-bb74zea7><span class="eyebrow" data-astro-cid-bb74zea7>${eyebrow}</span><h2 data-astro-cid-bb74zea7>${title}</h2></div> <div data-astro-cid-bb74zea7><p data-astro-cid-bb74zea7>${text}</p><a class="text-link" href="/services/secondary-processes/" data-astro-cid-bb74zea7>Explore secondary processes <span aria-hidden="true" data-astro-cid-bb74zea7>→</span></a></div> </div> ${imageName && renderTemplate`<div class="secondary-media" data-astro-cid-bb74zea7>${renderComponent($$result, "ProcessImage", $$ProcessImage, { "name": imageName, "alt": imageAlt, "data-astro-cid-bb74zea7": true })}</div>`} <div class="secondary-process-grid" data-astro-cid-bb74zea7> <article data-astro-cid-bb74zea7><span data-astro-cid-bb74zea7>01</span><h3 data-astro-cid-bb74zea7>Grinding</h3><p data-astro-cid-bb74zea7>For drawings that require a grinding step after machining, subject to geometry, tolerance and process review.</p></article> <article data-astro-cid-bb74zea7><span data-astro-cid-bb74zea7>02</span><h3 data-astro-cid-bb74zea7>Heat Treatment</h3><p data-astro-cid-bb74zea7>Coordinated to the material condition, hardness or treatment specification stated in your requirements.</p></article> <article data-astro-cid-bb74zea7><span data-astro-cid-bb74zea7>03</span><h3 data-astro-cid-bb74zea7>Surface Finishing</h3><p data-astro-cid-bb74zea7>Reviewed against the finish specification, masking needs, functional surfaces and post-finish dimensions.</p></article> </div> </div> </section> `;
}, "C:/Users/samla/Documents/belaroprecision/src/components/SecondaryProcessSupport.astro", void 0);

export { $$SecondaryProcessSupport as $ };
