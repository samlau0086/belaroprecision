import { b as createAstro, c as createComponent, m as maybeRenderHead, r as renderComponent, a as renderTemplate } from './astro/server_tSfdpAfE.mjs';
import 'piccolore';
import { $ as $$Image } from './_astro_assets_BONbeH_2.mjs';
import { i as images } from './images_CmlBbr2W.mjs';
/* empty css                         */

const $$Astro = createAstro("https://belaroprecision.com");
const $$ProcessImage = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$ProcessImage;
  const { name, alt, loading = "lazy", sizes = "(max-width: 700px) calc(100vw - 48px), (max-width: 1100px) 50vw, 550px" } = Astro2.props;
  const image = images[name];
  return renderTemplate`${maybeRenderHead()}<figure class="process-image" data-astro-cid-at7rruso>${renderComponent($$result, "Image", $$Image, { "src": image, "alt": alt, "widths": [480, 800, 1160, image.width], "sizes": sizes, "loading": loading, "decoding": "async", "fetchpriority": loading === "eager" ? "high" : "auto", "data-astro-cid-at7rruso": true })}</figure> `;
}, "C:/Users/samla/Documents/belaroprecision/src/components/ProcessImage.astro", void 0);

export { $$ProcessImage as $ };
