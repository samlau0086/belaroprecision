import { b as createAstro, c as createComponent, m as maybeRenderHead, e as addAttribute, a as renderTemplate } from './astro/server_tSfdpAfE.mjs';
import 'piccolore';
import 'clsx';

const $$Astro = createAstro("https://belaroprecision.com");
const $$SectionHeading = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$SectionHeading;
  const { eyebrow, title, text, light = false } = Astro2.props;
  return renderTemplate`${maybeRenderHead()}<div${addAttribute(["section-heading", light && "section-heading-light"], "class:list")}><span class="eyebrow">${eyebrow}</span><h2>${title}</h2>${text && renderTemplate`<p>${text}</p>`}</div>`;
}, "C:/Users/samla/Documents/belaroprecision/src/components/SectionHeading.astro", void 0);

export { $$SectionHeading as $ };
