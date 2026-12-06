import { b as createAstro, c as createComponent, m as maybeRenderHead, r as renderComponent, a as renderTemplate } from './astro/server_tSfdpAfE.mjs';
import 'piccolore';
import { $ as $$RfqForm } from './RfqForm_BxnGrDsX.mjs';
/* empty css                         */

const $$Astro = createAstro("https://belaroprecision.com");
const $$RfqSection = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$RfqSection;
  const { description, defaultProcess = "" } = Astro2.props;
  return renderTemplate`${maybeRenderHead()}<section class="section rfq-section" aria-labelledby="rfq-title" data-astro-cid-srvgm24u> <div class="container rfq-layout" data-astro-cid-srvgm24u> <div class="rfq-intro" data-astro-cid-srvgm24u> <span class="eyebrow" data-astro-cid-srvgm24u>REQUEST A QUOTE</span> <h2 id="rfq-title" data-astro-cid-srvgm24u>Your drawing.<br data-astro-cid-srvgm24u>Our technical review.</h2> <p data-astro-cid-srvgm24u>${description}</p> <p data-astro-cid-srvgm24u>One file up to 20 MB; use a ZIP for multiple drawings and models. Material availability, process scope, documents, price and estimated lead time are confirmed during quotation.</p> <p data-astro-cid-srvgm24u>Your drawings may contain confidential technical information. Avoid uploading sensitive files until suitable confidentiality arrangements have been agreed.</p> </div> ${renderComponent($$result, "RfqForm", $$RfqForm, { "defaultProcess": defaultProcess, "data-astro-cid-srvgm24u": true })} </div> </section> `;
}, "C:/Users/samla/Documents/belaroprecision/src/components/RfqSection.astro", void 0);

export { $$RfqSection as $ };
