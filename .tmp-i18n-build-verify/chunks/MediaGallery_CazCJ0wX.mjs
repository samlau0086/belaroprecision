import { b as createAstro, c as createComponent, m as maybeRenderHead, e as addAttribute, r as renderComponent, a as renderTemplate } from './astro/server_tSfdpAfE.mjs';
import 'piccolore';
import { $ as $$ProcessImage } from './ProcessImage_Cw_mD2e0.mjs';
import { i as images } from './images_CmlBbr2W.mjs';
/* empty css                         */

const $$Astro = createAstro("https://belaroprecision.com");
const $$MediaGallery = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$MediaGallery;
  const { items } = Astro2.props;
  return renderTemplate`${maybeRenderHead()}<div${addAttribute(["media-gallery", { "single-media": items.length === 1 }], "class:list")} data-astro-cid-zl76cuxx> ${items.map((item) => renderTemplate`<div${addAttribute(["media-card", { "document-card": item.document }], "class:list")} data-astro-cid-zl76cuxx> ${item.document ? renderTemplate`<a class="document-preview"${addAttribute(images[item.name].src, "href")} target="_blank" rel="noopener" aria-label="Open sample inspection report at full size (new tab)" data-astro-cid-zl76cuxx>${renderComponent($$result, "ProcessImage", $$ProcessImage, { "name": item.name, "alt": item.alt, "data-astro-cid-zl76cuxx": true })}</a>` : renderTemplate`${renderComponent($$result, "ProcessImage", $$ProcessImage, { "name": item.name, "alt": item.alt, "data-astro-cid-zl76cuxx": true })}`} <div class="media-caption" data-astro-cid-zl76cuxx><p class="media-title" data-astro-cid-zl76cuxx>${item.title}</p><p data-astro-cid-zl76cuxx>${item.caption}</p>${item.document && renderTemplate`<a class="text-link"${addAttribute(images[item.name].src, "href")} target="_blank" rel="noopener" data-astro-cid-zl76cuxx>View full-size sample <span aria-hidden="true" data-astro-cid-zl76cuxx>↗</span></a>`}</div> </div>`)} </div> `;
}, "C:/Users/samla/Documents/belaroprecision/src/components/MediaGallery.astro", void 0);

export { $$MediaGallery as $ };
