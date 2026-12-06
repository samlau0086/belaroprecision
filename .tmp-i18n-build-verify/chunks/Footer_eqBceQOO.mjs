import { c as createComponent, m as maybeRenderHead, e as addAttribute, d as renderScript, a as renderTemplate, b as createAstro, r as renderComponent, g as renderSlot, q as renderHead } from './astro/server_tSfdpAfE.mjs';
import 'piccolore';
/* empty css                          */
import 'clsx';

/** @param {Record<string, string | undefined>} env */
function resolveLiveChatConfig(env) {
  const enabled = 'true';
  if (!['true', 'false'].includes(enabled)) {
    throw new Error('PUBLIC_LIVECHAT_ENABLED 必须为 true 或 false');
  }
  const config = {
    enabled: enabled === 'true',
    scriptUrl: 'https://wsdesk.geekmt.com/livechat/embed.js',
    channelId: '3c60547b-7bb7-48c3-8f4a-813af839ff13',
  };
  let url;
  try { url = new URL(config.scriptUrl); } catch {
    throw new Error('PUBLIC_LIVECHAT_SCRIPT_URL 必须为有效 HTTPS 地址');
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.hash) {
    throw new Error('PUBLIC_LIVECHAT_SCRIPT_URL 必须为 HTTPS 地址，且不能包含凭证或片段');
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(config.channelId)) {
    throw new Error('PUBLIC_LIVECHAT_CHANNEL_ID 必须为 UUID 格式的公开频道标识');
  }
  return config;
}

const site = {
  legalName: "Shenzhen GEEKMATE Technology Co., Ltd.",
  legalNameZh: "深圳市极客码头科技有限公司",
  location: "Shajing, Bao'an District, Shenzhen, Guangdong, China",
  factoryLocation: "Mingsheng Machinery Factory, Building A, Yonglida Smart Industrial Park, No. 115 Xinhua South Road, Xinhe Community, Wanjiang Subdistrict, Dongguan, Guangdong, China",
  domain: "https://belaroprecision.com",
  email: "sales@belaroprecision.com",
  // Add only a published business number.
  whatsapp: "+86 186 8218 8709",
  whatsappUrl: "https://wa.me/8618682188709",
  description: "Precision CNC machining for OEM manufacturers. Drawing-based components for industrial machinery and automation applications."
};
const googleTagManagerId = ("").trim();
const liveChat = resolveLiveChatConfig();
const gravityForms = {
  graphqlUrl: ("").trim() || "https://wp.belaroprecision.com/graphql",
  formId: 1,
  // Actual database field IDs in form 1; recheck when switching forms.
  fields: {
    name: { id: 1, type: "name" },
    email: { id: 3, type: "email" },
    company: { id: 4, type: "text" },
    country: { id: 5, type: "text" },
    phone: { id: 6, type: "text" },
    process: { id: 7, type: "text" },
    material: { id: 8, type: "text" },
    quantity: { id: 9, type: "text" },
    tolerance: { id: 11, type: "text" },
    attachment: { id: 12, type: "file" },
    details: { id: 13, type: "text" },
    consent: { id: 14, type: "consent" },
    documents: { id: 15, type: "checkboxes", choices: [
      { inputId: 15.1, value: "FAI report" },
      { inputId: 15.2, value: "CMM / dimensional report" },
      { inputId: 15.3, value: "EN 10204 3.1 material cert" }
    ] },
    gclid: { id: 16, type: "text" },
    gbraid: { id: 18, type: "text" },
    wbraid: { id: 17, type: "text" }
  },
  uploadsEnabled: true,
  turnstileSiteKey: ("").trim()
};

const $$BackToTop = createComponent(($$result, $$props, $$slots) => {
  return renderTemplate`${maybeRenderHead()}<button${addAttribute(["back-to-top", { "with-livechat": liveChat.enabled }], "class:list")} type="button" aria-label="Back to top" title="Back to top" data-back-to-top hidden data-astro-cid-wlspcwf4> <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" data-astro-cid-wlspcwf4> <path d="M12 19V5M5 12l7-7 7 7" data-astro-cid-wlspcwf4></path> </svg> </button> ${renderScript($$result, "C:/Users/samla/Documents/belaroprecision/src/components/BackToTop.astro?astro&type=script&index=0&lang.ts")} `;
}, "C:/Users/samla/Documents/belaroprecision/src/components/BackToTop.astro", void 0);

const $$WhatsAppFloat = createComponent(($$result, $$props, $$slots) => {
  return renderTemplate`${maybeRenderHead()}<a${addAttribute(["whatsapp-float", { "with-livechat": liveChat.enabled }], "class:list")}${addAttribute(site.whatsappUrl, "href")} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" title="Chat on WhatsApp" data-whatsapp-float data-astro-cid-y4hhiakm> <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false" data-astro-cid-y4hhiakm> <path d="M20.52 3.48A11.87 11.87 0 0 0 12.04 0C5.46 0 .1 5.35.1 11.94c0 2.1.55 4.16 1.6 5.97L0 24l6.24-1.64a11.93 11.93 0 0 0 5.8 1.48h.01c6.58 0 11.94-5.35 11.95-11.94a11.87 11.87 0 0 0-3.48-8.42ZM12.05 21.8a9.9 9.9 0 0 1-5.05-1.38l-.36-.21-3.7.97.99-3.61-.24-.37a9.88 9.88 0 0 1-1.52-5.26c0-5.47 4.45-9.92 9.92-9.92a9.85 9.85 0 0 1 7.02 2.91 9.85 9.85 0 0 1 2.9 7.02c0 5.47-4.45 9.92-9.96 9.85Zm5.44-7.43c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.48-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.09 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z" data-astro-cid-y4hhiakm></path> </svg> </a> `;
}, "C:/Users/samla/Documents/belaroprecision/src/components/WhatsAppFloat.astro", void 0);

var __freeze$1 = Object.freeze;
var __defProp$1 = Object.defineProperty;
var __template$1 = (cooked, raw) => __freeze$1(__defProp$1(cooked, "raw", { value: __freeze$1(cooked.slice()) }));
var _a$1;
const $$LiveChat = createComponent(($$result, $$props, $$slots) => {
  return renderTemplate`${renderTemplate(_a$1 || (_a$1 = __template$1(["<script async", "", "><\/script>"])), addAttribute(liveChat.scriptUrl, "src"), addAttribute(liveChat.channelId, "data-channel"))}`;
}, "C:/Users/samla/Documents/belaroprecision/src/components/LiveChat.astro", void 0);

const $$AdAttribution = createComponent(($$result, $$props, $$slots) => {
  return renderTemplate`${maybeRenderHead()}<section class="ad-attribution" data-ad-preferences hidden aria-labelledby="ad-preferences-heading" data-astro-cid-bfdqkj4i> <div class="ad-attribution-copy" data-astro-cid-bfdqkj4i> <h2 id="ad-preferences-heading" data-astro-cid-bfdqkj4i>Advertising preferences</h2> <p data-astro-cid-bfdqkj4i>May we save Google Ads click identifiers for up to 30 days and include them with your quote request to measure advertising results? Your enquiry works either way. <a href="/cookie-policy/" data-astro-cid-bfdqkj4i>Cookie Policy</a></p> </div> <div class="ad-attribution-actions" data-astro-cid-bfdqkj4i> <button type="button" class="button button-outline" data-ad-deny data-astro-cid-bfdqkj4i>Decline</button> <button type="button" class="button button-orange" data-ad-allow data-astro-cid-bfdqkj4i>Allow</button> </div> </section> ${renderScript($$result, "C:/Users/samla/Documents/belaroprecision/src/components/AdAttribution.astro?astro&type=script&index=0&lang.ts")} `;
}, "C:/Users/samla/Documents/belaroprecision/src/components/AdAttribution.astro", void 0);

var __freeze = Object.freeze;
var __defProp = Object.defineProperty;
var __template = (cooked, raw) => __freeze(__defProp(cooked, "raw", { value: __freeze(cooked.slice()) }));
var _a, _b, _c;
const $$Astro$2 = createAstro("https://belaroprecision.com");
const $$BaseLayout = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro$2, $$props, $$slots);
  Astro2.self = $$BaseLayout;
  const { title = "Precision CNC Machining for OEM Manufacturers", description = site.description, canonical, noindex = false, lang = "en", alternates = [] } = Astro2.props;
  const pageTitle = title.includes("Belaro Precision") ? title : `${title} | Belaro Precision`;
  const canonicalUrl = canonical ?? new URL(Astro2.url.pathname, site.domain).toString();
  return renderTemplate(_c || (_c = __template(["<html", '> <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="generator"', "><title>", '</title><meta name="description"', ">", "", "", '<meta property="og:title"', '><meta property="og:description"', '><meta property="og:url"', '><meta property="og:locale"', ">", '<meta name="theme-color" content="#101f35"><script>window.dataLayer = window.dataLayer || [];<\/script>', "", '<link rel="icon" href="/belaroprecision-favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" type="image/webp" href="/belaroprecision-logo-favicon.webp" sizes="444x444"><link rel="apple-touch-icon" href="/belaroprecision-apple-touch-icon.png" sizes="180x180"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous"><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">', "</head> <body> ", " ", " ", " ", " ", " ", " ", " </body> </html>"])), addAttribute(lang, "lang"), addAttribute(Astro2.generator, "content"), pageTitle, addAttribute(description, "content"), !noindex && renderTemplate`<link rel="canonical"${addAttribute(canonicalUrl, "href")}>`, !noindex && alternates.map((item) => renderTemplate`<link rel="alternate"${addAttribute(item.locale === "zh-cn" ? "zh-CN" : "en-US", "hreflang")}${addAttribute(new URL(item.href, site.domain).href, "href")}>`), !noindex && alternates.find((item) => item.locale === "en-us") && renderTemplate`<link rel="alternate" hreflang="x-default"${addAttribute(new URL(alternates.find((item) => item.locale === "en-us").href, site.domain).href, "href")}>`, addAttribute(pageTitle, "content"), addAttribute(description, "content"), addAttribute(canonicalUrl, "content"), addAttribute(lang === "zh-CN" ? "zh_CN" : "en_US", "content"), noindex && renderTemplate`<meta name="robots" content="noindex, follow">`, googleTagManagerId && renderTemplate(_a || (_a = __template(["<script>\n      window.dataLayer = window.dataLayer || [];\n      window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });\n    <\/script>"]))), googleTagManagerId && renderTemplate(_b || (_b = __template(["<script async", "><\/script>"])), addAttribute(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(googleTagManagerId)}`, "src")), renderHead(), googleTagManagerId && renderTemplate`<noscript><iframe${addAttribute(`https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(googleTagManagerId)}`, "src")} height="0" width="0" style="display:none;visibility:hidden" title="Google Tag Manager"></iframe></noscript>`, renderSlot($$result, $$slots["default"]), renderComponent($$result, "BackToTop", $$BackToTop, {}), renderComponent($$result, "WhatsAppFloat", $$WhatsAppFloat, {}), renderComponent($$result, "LiveChat", $$LiveChat, {}), renderComponent($$result, "AdAttribution", $$AdAttribution, {}), renderScript($$result, "C:/Users/samla/Documents/belaroprecision/src/layouts/BaseLayout.astro?astro&type=script&index=0&lang.ts"));
}, "C:/Users/samla/Documents/belaroprecision/src/layouts/BaseLayout.astro", void 0);

const orders = {
  id: "production",
  title: "Production & Orders",
  intro: "Initial parts, low-volume batches and repeat production are reviewed against your drawing. There is no fixed MOQ; order suitability, price and estimated lead time are confirmed after technical review.",
  items: [
    ["First order", "Share the controlled drawing revision, quantity, material specification, critical features and required documents. Agree the first-part approval and inspection scope before production."],
    ["Repeat production", "Identify drawing changes, annual demand and batch quantities. Material availability and delivery timing are reviewed for each order, not assumed from a previous quotation."]
  ],
  link: ["/services/production/", "Explore OEM production"]
};
const commonFaqs = [
  ["What files should I send?", "Send a dimensioned PDF drawing and a STEP model where available. Include revision, material specification, quantity, critical tolerances and acceptance requirements. Upload one file up to 20 MB, or use a ZIP for related drawings and models."],
  ["Can you guarantee a standard tolerance or delivery time?", "Tolerance feasibility, inspection methods, price and estimated lead time are confirmed for the specific drawing, material, quantity and processing route. No blanket machining tolerance or fixed delivery time applies to every part."],
  ["How are surface finishing, price and lead time confirmed?", "Include the required finish, appearance, masking and after-finishing dimensions in the RFQ. Any finishing route is reviewed for the specific material and supplier availability. Price and estimated lead time depend on material procurement, geometry, quantity, machining, inspection and finishing scope, and are confirmed after technical review."],
  ["Are small quantities and material documents available?", "There is no fixed MOQ. Request material records, dimensional reports or other documents in the RFQ. Availability, traceability, inspection coverage and cost must be agreed before order acceptance; documents are not automatically included."]
];
const materialPages = [
  {
    slug: "brass-cnc-machining",
    name: "Brass",
    title: "Precision Brass CNC Machining for OEM Components",
    description: "Drawing-based brass CNC turning and milling for connectors, bushings and threaded components. Review C360, lead requirements, interfaces, plating and inspection.",
    intro: "Drawing-based brass connectors, bushings and threaded components for industrial assemblies. Start with the alloy specification and the interfaces that control fit and function.",
    image: "hero-cnc-turning",
    sections: [
      { id: "capabilities", title: "Brass Machining Capabilities", intro: "Drawing-based CNC milling and turning for brass components, with the alloy, geometry and functional interfaces reviewed before production.", items: [
        ["Milled & turned features", "Faces, pockets, slots, stepped diameters, bores and grooves for custom OEM parts."],
        ["Precision interfaces", "Hole positions, internal and external threads, sealing seats and mating surfaces reviewed against drawing datums and acceptance requirements."],
        ["Complex geometry & small edges", "Cross-holes, thin sections and multi-side features reviewed for workholding, tool access and burr removal at intersecting passages."]
      ], link: ["/services/cnc-machining/", "Explore CNC capabilities"] },
      { id: "grades", title: "Brass Grades", intro: "C360 is an enquiry option in our material selector. Exact standard, temper, procurement and suitability are confirmed for each project; no substitution is assumed.", items: [
        ["C360 / C36000", "A leaded free-cutting brass. Specify the governing material standard and condition rather than using “brass” as the complete purchase specification."],
        ["Lead restrictions & alternatives", "If lead content is restricted, state the permitted composition and application requirements. Request a specific alternative for procurement and machining review; C360 must not be treated as a lead-free grade."],
        ["Service environment", "Identify fluid contact, operating conditions and any electrical, drinking-water or other compliance requirements. Suitability and supporting documentation require separate agreement."]
      ] },
      { id: "components", title: "Typical Brass Components", intro: "Explore illustrated component families for drawing-based enquiries.", items: [
        ["Connectors & threaded adapters", "Internal and external threads, ports, wrench flats and seating faces. Specify thread standard, engagement, sealing geometry and any leak-test requirement."],
        ["Bushings & sleeves", "Concentric bores, shoulders, grooves and mating diameters. Mark fit, wall thickness and surface requirements."],
        ["Custom inserts & small bodies", "Turned profiles, cross-holes, milled flats and mounting features. Identify small edges and passages where burrs could affect assembly."]
      ], link: ["/machined-parts/", "Browse representative part families"] },
      { id: "processes", title: "CNC Machining Processes", intro: "The route combines the required rotational and prismatic features, with tool access, workholding and inspection reviewed from the drawing.", items: [
        ["CNC Turning", "Diameters, bores, grooves and threads reviewed together with thread runouts, locating datums and thin sections."],
        ["CNC Milling / 3-Axis", "Accessible faces, flats, slots, cross-holes and hole patterns for prismatic brass features."],
        ["3+2-Axis Milling", "Fixed-angle positioning for inclined and multi-side features, with the rotary axes stationary during cutting."],
        ["Simultaneous 5-Axis", "Coordinated linear and rotary motion for complex surfaces and multi-directional tool access, where suitable for the drawing."]
      ], link: ["/services/cnc-turning/", "Explore CNC turning"] },
      { id: "quality", title: "Tolerances & Quality Control", intro: "Identify the features that determine assembly and service performance. Tolerances and measurement scope are agreed per drawing.", items: [
        ["Dimensional acceptance", "Define datums, concentricity or runout requirements, bore fits, thread gauges and surface requirements. Request first-part or batch reports when needed."],
        ["Functional checks", "Specify any leak, cleanliness, conductivity or assembly check separately. These tests are not automatically included in a dimensional inspection."],
        ["Burrs & sealing edges", "Define edge breaks, intersecting-hole access, clean passages and sealing surfaces. Agree visual and functional acceptance rather than leaving edge treatment unspecified."]
      ], link: ["/quality/", "Review quality requirements"] },
      { id: "finishing", title: "Surface Finishing", intro: "Plating, polishing or other finishing requests are reviewed through the supplier network. Availability, compatibility and inspection scope are confirmed before order acceptance.", items: [
        ["Plating specification", "State the coating system, thickness, appearance and documentation requirements. Mark masking areas, threads and electrical or sealing contact surfaces."],
        ["Polishing & appearance", "Identify cosmetic faces, target roughness or reference appearance and edge requirements. Confirm the preparation and treatment route before order acceptance."],
        ["After-treatment fit", "Indicate whether dimensions and thread acceptance apply before or after treatment. Include cosmetic reference samples where appearance matters."]
      ], link: ["/services/secondary-processes/", "Discuss secondary processes"] },
      orders
    ],
    faqs: [
      ["Is C360 lead-free?", "No. C360 / C36000 is a leaded brass. If your application restricts lead, provide the governing requirements and an approved material specification for review. No lead-free substitution or compliance claim is automatic."],
      ["Can brass parts be supplied plated?", "Submit the coating specification, thickness, masking, target appearance and final dimensional requirements. Supplier availability, compatibility and cost are confirmed during quotation."],
      ...commonFaqs
    ],
    rfq: "Include the brass alloy and temper, lead restrictions, thread and sealing details, quantity, plating requirements and required inspection records."
  },
  {
    slug: "carbon-alloy-steel-cnc-machining",
    name: "Carbon & Alloy Steel",
    title: "Precision Carbon & Alloy Steel CNC Machining for OEM Components",
    description: "Custom CNC-machined carbon and alloy steel shafts, blocks and plates. Review 1018, 1045, 4140, material condition, heat treatment, hardness and corrosion protection.",
    intro: "Drawing-based steel shafts, blocks and structural components. Align the grade, supplied condition and final hardness before defining the machining route.",
    image: "hero-cnc-milling",
    sections: [
      { id: "capabilities", title: "Carbon & Alloy Steel Machining Capabilities", intro: "CNC milling and turning for drawing-based steel components, with the supplied condition, final hardness and treatment sequence reviewed together.", items: [
        ["Milling & turning", "Faces, pockets, slots, stepped shafts, bores, grooves and threads for industrial OEM assemblies."],
        ["Precision features", "Locating holes, bearing fits, shoulders and mating faces reviewed against datum, runout and surface requirements."],
        ["Complex & treated parts", "Multi-side geometry and critical features reviewed for rigidity, tool access, hardness, machining allowance and potential treatment distortion."]
      ], link: ["/services/cnc-machining/", "Explore CNC capabilities"] },
      { id: "grades", title: "Carbon & Alloy Steel Grades", intro: "1018, 1045 and 4140 are existing enquiry options, not interchangeable specifications or guarantees of stock. State the governing standard, supply condition and final requirements.", items: [
        ["Carbon Steel 1018", "Submit the required product form and supplied condition, together with the drawing features and service requirements for review."],
        ["Carbon Steel 1045", "Identify required hardness and any heat-treatment specification. Do not assume the same processing route or acceptance criteria as 1018."],
        ["Alloy Steel 4140", "Distinguish annealed, prehardened or other specified conditions. Include hardness range, test locations and any required material records."]
      ] },
      { id: "components", title: "Typical Carbon & Alloy Steel Components", intro: "Explore illustrated component families for equipment and machinery, quoted to your drawing.", items: [
        ["Shafts, pins & sleeves", "Turned diameters, shoulders, bores and grooves reviewed for fit, runout, hardness and final surface requirements."],
        ["Blocks, plates & mounting parts", "Milled faces, pockets, slots and hole patterns reviewed for flatness, locating datums and machining access."],
        ["Custom housings & bodies", "Multi-face features, bores and threaded interfaces reviewed against material condition and critical load-bearing requirements."]
      ], link: ["/services/cnc-machining/", "Explore machining capabilities"] },
      { id: "processes", title: "CNC Machining Processes", intro: "Select the machining route around the steel condition, tool access and final requirements. Plan machining around heat treatment, with supplier scope confirmed per order.", items: [
        ["CNC Milling / 3-Axis", "Accessible faces, pockets, slots and hole patterns on blocks, plates and mounting components."],
        ["CNC Turning", "Diameters, shoulders, bores, grooves and threads for shafts, pins and sleeves."],
        ["3+2-Axis Milling", "Fixed-angle positioning for inclined faces and multi-side features; rotary axes remain stationary during cutting."],
        ["Simultaneous 5-Axis", "Coordinated linear and rotary motion for complex surfaces and multi-directional tool access where suitable."],
        ["Heat-treatment sequence", "Agree rough-machining stages, remaining stock and protected surfaces before treatment. Review final fits, distortion acceptance and finish machining or grinding after treatment; feasibility depends on hardness and geometry."]
      ], link: ["/services/secondary-processes/", "Review heat treatment coordination"] },
      { id: "quality", title: "Tolerances & Quality Control", intro: "Define acceptance at the final delivered condition rather than treating material, machining and heat treatment as unrelated requirements.", items: [
        ["Critical interfaces", "Mark datum systems, fits, hole positions, runout and surface requirements. Identify which dimensions apply after heat treatment and coating."],
        ["Inspection records", "Request dimensional reports, hardness records and material certificates with the RFQ. Their availability, measurement methods and batch coverage must be confirmed."],
        ["Hardness verification", "Specify hardness test method, locations, acceptable range and documentation. Any destructive testing or special metallurgical verification requires separate agreement."]
      ], link: ["/quality/", "Discuss inspection scope"] },
      { id: "finishing", title: "Surface Finishing", intro: "State the storage, shipping and service environment, together with any oil-free or cleanliness requirements. Protection and treatment methods are agreed per project.", items: [
        ["Surface treatment", "Submit any black oxide, plating or coating specification for supplier review. Define coating thickness, masking and post-treatment dimensional acceptance."],
        ["Shipping protection", "Agree temporary corrosion protection, separated packing, identification and protected precision faces. Identify surfaces where oils or residues are prohibited."]
      ], link: ["/services/secondary-processes/", "Discuss coordinated finishing"] },
      orders
    ],
    faqs: [
      ["Can I substitute 1018, 1045 or 4140?", "No substitution is assumed. The exact grade, standard, supplied condition, hardness and service requirements must be specified and approved before production."],
      ["Can you machine heat-treated steel?", "Provide the grade, actual or required hardness, geometry and final tolerances. Machining and any grinding route are reviewed before a commitment is made; not every hardened feature is suitable for the same process."],
      ["When should dimensions be inspected?", "Identify which requirements apply after heat treatment, finish machining and coating. Agree inspection stages, hardness checks and final acceptance during technical review."],
      ...commonFaqs
    ],
    rfq: "Include steel grade and condition, supplied and final hardness, treatment sequence, final fits, corrosion protection, quantities and inspection requirements."
  },
  {
    slug: "titanium-cnc-machining",
    name: "Titanium",
    title: "Precision Titanium CNC Machining for OEM Components",
    description: "Drawing-based titanium CNC milling and turning. Review Grade 2 and Grade 5 specifications, thin walls, critical interfaces, traceability and inspection requirements.",
    intro: "Drawing-based titanium components for industrial OEM assemblies. Technical review starts with the exact grade, material condition and critical interfaces.",
    image: "hero-cnc-milling",
    sections: [
      { id: "capabilities", title: "Titanium Machining Capabilities", intro: "Drawing-based CNC milling and turning for titanium OEM components. Review tool access, heat management, rigidity and critical interfaces before confirming feasibility.", items: [
        ["Milled & turned features", "Pockets, profiles, stepped diameters, bores, grooves and threads reviewed against the exact titanium grade and condition."],
        ["Precision interfaces", "Locating holes, mating faces and concentric features reviewed together with datum systems and inspection access."],
        ["Thin walls & deep features", "Identify minimum wall sections, deep pockets and long tool reaches early. Agree workholding, feature sequence and any design changes before production."]
      ], link: ["/services/cnc-machining/", "Explore machining capabilities"] },
      { id: "grades", title: "Titanium Grades", intro: "Titanium Grade 2 and Grade 5 are enquiry options. Procurement, product form, condition and documentation are confirmed per project; the grades are not assumed to be interchangeable.", items: [
        ["Titanium Grade 2", "Specify the required standard, product form and condition. Share the operating environment and design requirements rather than relying on the grade name alone."],
        ["Titanium Grade 5", "State the exact material specification and condition, including any additional acceptance requirements. Grade 5 does not automatically imply an ELI or implant specification."],
        ["Material records", "Request the required certificates and batch traceability before quotation. Documentation availability and the chain of identification must be agreed before material procurement."]
      ] },
      { id: "components", title: "Typical Titanium Components", intro: "Explore illustrated component geometries. Include any required supplier approvals, qualifications and documentation with your enquiry.", items: [
        ["Brackets & mounting parts", "Profiles, pockets and locating holes with controlled wall thickness and interface geometry."],
        ["Shafts, sleeves & connectors", "Rotational features and mating surfaces reviewed for fit, runout, thread details and assembly requirements."],
        ["Custom housings & bodies", "Multi-face features, internal access and edge requirements reviewed together with inspection feasibility."]
      ], link: ["/machined-parts/", "Browse component geometry examples"] },
      { id: "processes", title: "CNC Machining Processes", intro: "Select the route around tool access, rigidity, heat management and feature stability for the specified titanium grade.", items: [
        ["CNC Milling / 3-Axis", "Accessible faces, pockets, profiles and hole patterns, with cutting sequence and workholding reviewed for the geometry."],
        ["CNC Turning", "Bores, shoulders, grooves and threads reviewed together with locating datums and final surface condition."],
        ["3+2-Axis Milling", "Fixed-angle positioning for inclined holes and multi-side features; rotary axes remain stationary during cutting."],
        ["Simultaneous 5-Axis", "Coordinated linear and rotary motion for complex surfaces and multi-directional access where appropriate to the drawing."]
      ], link: ["/services/cnc-machining/", "Explore machining capabilities"] },
      { id: "quality", title: "Tolerances & Quality Control", intro: "Mark the dimensions and surfaces that determine function. Inspection scope is agreed per feature, without a universal tolerance claim.", items: [
        ["Dimensions & datums", "Define fits, hole positions, runout, thin-wall acceptance and measurement access. Request dimensional reports with the quotation."],
        ["Edges & contact surfaces", "Specify burr limits, edge breaks, surface roughness, thread condition and cleanliness requirements. Additional surface-integrity tests require separate review."],
        ["Application qualification", "State all required supplier approvals, process qualifications and documents. This page does not claim aerospace certification, medical qualification or implant-grade production."]
      ], link: ["/quality/", "Review quality requirements"] },
      { id: "finishing", title: "Surface Finishing", intro: "Do not assume an aluminum or steel finishing route applies to titanium. Any treatment is reviewed for the specified titanium grade and application.", items: [
        ["Specified treatment only", "Submit anodizing, blasting, polishing or other treatment specifications for supplier review. Availability, compatibility, masking and final dimensions require agreement."],
        ["Surface protection", "Define acceptable handling marks, cleaning requirements, contact-face protection and individual packing where needed. Special cleaning validation is not automatic."]
      ], link: ["/services/secondary-processes/", "Discuss finishing requirements"] },
      orders
    ],
    faqs: [
      ["Are Grade 2 and Grade 5 interchangeable?", "No. Specify the exact grade, standard, product form and condition required by the design. Any material change needs explicit approval."],
      ["Do you offer certified aerospace or implant parts?", "No such qualification is implied by this page. Provide all required approvals, material specifications, process qualifications and traceability requirements for a separate capability review before placing an order."],
      ["Can thin walls and complex features be machined?", "Send the model and drawing with wall thickness, deep features, critical surfaces and tolerances identified. Workholding, access, inspection and feature stability are reviewed before feasibility is confirmed."],
      ...commonFaqs
    ],
    rfq: "Include the titanium grade, standard and condition, traceability requirements, critical walls and interfaces, surface acceptance, quantities and application-specific approvals."
  },
  {
    slug: "engineering-plastics-cnc-machining",
    name: "Engineering Plastics",
    title: "Precision Engineering Plastics CNC Machining for OEM Components",
    description: "Custom CNC-machined engineering plastic parts. Review POM, PA, PEEK, PTFE, ABS, PC and PMMA with grade, environment, dimensional stability and functional fits.",
    intro: "Drawing-based polymer components for equipment and machinery. Select the exact material around the operating environment, functional fit and inspection conditions.",
    image: "hero-cnc-milling",
    sections: [
      { id: "capabilities", title: "Engineering Plastics Machining Capabilities", intro: "CNC milling and turning for drawing-based polymer components. Review geometry and operating conditions together before confirming material and machining suitability.", items: [
        ["Milled & turned features", "Pockets, profiles, bores, shoulders, grooves, threads and precision hole patterns reviewed for clamping, thin sections and burr control."],
        ["Temperature, moisture & chemicals", "State normal and peak temperatures, humidity, fluid contact and cleaning agents. Identify whether dimensions must be accepted dry, conditioned or in the service environment."],
        ["Load, movement & fit", "Define sustained loads, sliding contact, press fits and expected duty. Request a review of creep, wear and assembly behavior where relevant."],
        ["Special requirements", "Specify electrical, optical, food-contact, medical, flame or other requirements with their governing standards. A polymer family name is not evidence of compliance."]
      ] },
      { id: "grades", title: "Engineering Plastics Grades", intro: "The following families are listed in our enquiry form. Exact manufacturer grade, stock form, filler, color, procurement and suitability are confirmed per project; no family-level substitution is assumed.", items: [
        ["POM / Acetal & Nylon / PA", "Specify the exact grade, filled or unfilled condition and moisture acceptance. For PA, agree conditioning and inspection requirements where moisture-related dimensional change matters."],
        ["PEEK & PTFE", "Identify the exact formulation and any reinforcement or filler. Provide temperature, chemical exposure, load and dimensional requirements for review."],
        ["ABS, Polycarbonate / PC & PMMA / Acrylic", "Define grade and color, cosmetic surfaces and any optical or transparency requirements. Clear appearance, polished edges and optical performance require separate acceptance criteria."]
      ] },
      { id: "components", title: "Typical Engineering Plastics Components", intro: "Explore illustrated component geometries for one-off and batch enquiries. Include any application-specific qualifications with your requirements.", items: [
        ["Bushings, sleeves & spacers", "Turned bores, shoulders and mating diameters with fit, wall thickness and assembly conditions defined."],
        ["Guides, wear pads & fixtures", "Milled profiles, slots and mounting patterns reviewed against contact conditions and locating requirements."],
        ["Housings, covers & machined blocks", "Pockets, thin sections and multi-side holes reviewed for wall stability, appearance and assembly access."]
      ], link: ["/services/cnc-machining/", "Explore milling and turning"] },
      { id: "processes", title: "CNC Machining Processes", intro: "Select the machining route for the polymer grade, stock form, geometry and workholding requirements, with heat and stock removal considered during review.", items: [
        ["CNC Milling / 3-Axis", "Accessible faces, profiles, slots, pockets and mounting holes on guides, fixtures and blocks."],
        ["CNC Turning", "Bores, shoulders, grooves and mating diameters for bushings, sleeves and spacers."],
        ["3+2-Axis Milling", "Fixed-angle positioning for inclined and multi-side features; rotary axes remain stationary during cutting."],
        ["Simultaneous 5-Axis", "Coordinated linear and rotary motion where complex surfaces and tool access justify the route for the specific polymer part."],
        ["Stock removal & conditioning", "Review thin walls, clamping and any intermediate conditioning or stress-relief request. These steps are confirmed for the specific grade, not universally applied."]
      ], link: ["/services/cnc-machining/", "Explore machining capabilities"] },
      { id: "quality", title: "Tolerances & Quality Control", intro: "Agree the inspection environment and delivered material state. Moisture uptake and internal stress can affect dimensional stability; the review must consider the particular polymer and stock.", items: [
        ["Measurement conditions", "Specify temperature, humidity or conditioning state where required. Define when measurements are taken and which dimensions control assembly."],
        ["Functional acceptance", "Identify free-state dimensions, installed fits, seal contact and load conditions. Avoid applying metal-part tolerances without a material-specific feasibility review."],
        ["Inspection reports", "Identify critical dimensions and request first-part or batch dimensional reports. Measurement methods, conditioning state, coverage and document availability are agreed before production."]
      ], link: ["/quality/", "Discuss dimensional acceptance"] },
      { id: "finishing", title: "Surface Finishing", intro: "Specify plastic-part acceptance directly rather than copying a metal plating or anodizing specification. Additional finishing and cleaning processes are agreed per grade and application.", items: [
        ["Burrs & surface condition", "Mark edge breaks, allowable tool marks, scratch-sensitive surfaces and any restrictions on residues or cleaning agents."],
        ["Optical & cosmetic requests", "Define the required viewing surfaces and reference appearance. A machined PC or PMMA part is not automatically optically clear or optical-grade."],
        ["Handling & packaging", "Request protection of cosmetic faces, separation of delicate sections and appropriate material identification. Special cleanliness or validated packaging requires separate agreement."]
      ] },
      orders
    ],
    faqs: [
      ["Which engineering plastic should I select?", "Share operating temperature, moisture, chemicals, loading, friction, electrical and compliance requirements. Specify the approved manufacturer grade, filler and color where available; POM, PA, PEEK and PTFE are not interchangeable."],
      ["Can plastic parts use the same tolerances as metal parts?", "Not by default. Grade, stock form, wall thickness, clamping, temperature, moisture and measurement state must be reviewed. Define the functional fit and agreed inspection conditions."],
      ["Are food-contact, medical or flame ratings included?", "No. State the exact grade, governing requirements and documents needed. Procurement, traceability and supporting documentation must be confirmed for the particular material and order."],
      ...commonFaqs
    ],
    rfq: "Include polymer and manufacturer grade, filler and color, operating conditions, conditioning and measurement requirements, functional fits, quantities and required documentation."
  }
];
const materialLinks = [
  { href: "/materials/aluminum-cnc-machining/", label: "Aluminum CNC Machining" },
  { href: "/materials/stainless-steel-cnc-machining/", label: "Stainless Steel CNC Machining" },
  ...materialPages.map((page) => ({ href: `/materials/${page.slug}/`, label: `${page.name} CNC Machining` }))
];

const siteBusinessPaths = [
  "/",
  "/about/",
  "/contact/",
  "/industries/",
  "/machined-parts/",
  "/quality/",
  "/services/",
  "/services/cnc-machining/",
  "/services/cnc-milling/",
  "/services/cnc-turning/",
  "/services/secondary-processes/",
  "/services/production/",
  "/materials/aluminum-cnc-machining/",
  "/materials/stainless-steel-cnc-machining/",
  "/materials/brass-cnc-machining/",
  "/materials/carbon-alloy-steel-cnc-machining/",
  "/materials/titanium-cnc-machining/",
  "/materials/engineering-plastics-cnc-machining/",
  "/privacy-policy/",
  "/cookie-policy/",
  "/terms-of-use/"
];
const businessPathSet = new Set(siteBusinessPaths);
function stripChinesePrefix(pathname) {
  const stripped = pathname.replace(/^\/zh-cn(?=\/|$)/, "");
  return stripped || "/";
}
function chinesePath(pathname) {
  const source = stripChinesePrefix(pathname);
  return source === "/" ? "/zh-cn/" : `/zh-cn${source}`;
}
function siteAlternates(pathname) {
  const source = stripChinesePrefix(pathname);
  if (!businessPathSet.has(source)) return [];
  return [
    { locale: "en-us", href: source },
    { locale: "zh-cn", href: chinesePath(source) }
  ];
}

const $$Astro$1 = createAstro("https://belaroprecision.com");
const $$Header = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro$1, $$props, $$slots);
  Astro2.self = $$Header;
  const { quoteHref = "/contact/", alternates = [] } = Astro2.props;
  const locale = Astro2.url.pathname.startsWith("/zh-cn/") ? "zh-cn" : "en-us";
  const resolvedAlternates = alternates.length ? alternates : siteAlternates(Astro2.url.pathname);
  const languages = [{ code: "en-us", label: "English", flag: "gb" }, { code: "zh-cn", label: "\u4E2D\u6587", flag: "cn" }];
  return renderTemplate`${maybeRenderHead()}<header class="site-header" data-astro-cid-3ef6ksr2> <div class="container nav-wrap" data-astro-cid-3ef6ksr2> <a class="brand" href="/" aria-label="Belaro Precision home" data-astro-cid-3ef6ksr2><img class="brand-logo" src="/belaroprecision-logo.webp" width="80" height="56" alt="" data-astro-cid-3ef6ksr2><span class="brand-copy" data-astro-cid-3ef6ksr2><strong data-astro-cid-3ef6ksr2>BELARO</strong><small data-astro-cid-3ef6ksr2>PRECISION</small></span></a> <nav class="desktop-nav" aria-label="Main navigation" data-astro-cid-3ef6ksr2> <div class="nav-dropdown" data-astro-cid-3ef6ksr2> <a class="nav-dropdown-trigger" href="/services/" aria-haspopup="true" data-astro-cid-3ef6ksr2>Capabilities <svg class="nav-chevron" viewBox="0 0 10 6" aria-hidden="true" focusable="false" data-astro-cid-3ef6ksr2><path d="M1 1h8L5 5Z" fill="currentColor" stroke="none" data-astro-cid-3ef6ksr2></path></svg></a> <div class="nav-dropdown-menu" aria-label="Capabilities submenu" data-astro-cid-3ef6ksr2> <a href="/services/" data-astro-cid-3ef6ksr2>All Capabilities</a> <a href="/services/cnc-machining/" data-astro-cid-3ef6ksr2>CNC Machining</a> <a href="/services/cnc-milling/" data-astro-cid-3ef6ksr2>CNC Milling</a> <a href="/services/cnc-milling/#three-axis" data-astro-cid-3ef6ksr2>3-Axis CNC Machining</a> <a href="/services/cnc-milling/#three-plus-two" data-astro-cid-3ef6ksr2>3+2 CNC Milling</a> <a href="/services/cnc-milling/#five-axis" data-astro-cid-3ef6ksr2>5-Axis CNC Machining</a> <a href="/services/cnc-turning/" data-astro-cid-3ef6ksr2>CNC Turning</a> <a href="/services/secondary-processes/" data-astro-cid-3ef6ksr2>Secondary Processes</a> <a href="/services/production/" data-astro-cid-3ef6ksr2>OEM &amp; Low-Volume Production</a> </div> </div> <div class="nav-dropdown materials-dropdown" data-astro-cid-3ef6ksr2> <a class="nav-material-trigger" href="/materials/aluminum-cnc-machining/" aria-haspopup="true" data-astro-cid-3ef6ksr2>Materials <svg class="nav-chevron" viewBox="0 0 10 6" aria-hidden="true" focusable="false" data-astro-cid-3ef6ksr2><path d="M1 1h8L5 5Z" fill="currentColor" stroke="none" data-astro-cid-3ef6ksr2></path></svg></a> <div class="nav-dropdown-menu" aria-label="Materials submenu" data-astro-cid-3ef6ksr2>${materialLinks.map((item) => renderTemplate`<a${addAttribute(item.href, "href")} data-astro-cid-3ef6ksr2>${item.label}</a>`)}</div> </div> <a href="/machined-parts/" data-astro-cid-3ef6ksr2>Machined Parts</a><a href="/industries/" data-astro-cid-3ef6ksr2>Industries</a><a href="/quality/" data-astro-cid-3ef6ksr2>Quality</a><a href="/about/" data-astro-cid-3ef6ksr2>About</a> </nav> <details class="language-switcher" data-astro-cid-3ef6ksr2> <summary${addAttribute(locale === "zh-cn" ? "\u9009\u62E9\u8BED\u8A00" : "Select language", "aria-label")} data-astro-cid-3ef6ksr2><span${addAttribute(["fi", `fi-${locale === "zh-cn" ? "cn" : "gb"}`], "class:list")} aria-hidden="true" data-astro-cid-3ef6ksr2></span> ${locale === "zh-cn" ? "\u4E2D\u6587" : "English"} <svg class="language-chevron" viewBox="0 0 10 6" aria-hidden="true" focusable="false" data-astro-cid-3ef6ksr2><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" data-astro-cid-3ef6ksr2></path></svg></summary> <div class="language-dropdown" data-astro-cid-3ef6ksr2> ${languages.map((language) => {
    const target = resolvedAlternates.find((item) => item.locale === language.code);
    return target ? renderTemplate`<a${addAttribute(target.href, "href")}${addAttribute(language.code === "zh-cn" ? "zh-CN" : "en-US", "lang")}${addAttribute(locale === language.code ? "page" : void 0, "aria-current")} data-astro-cid-3ef6ksr2><span${addAttribute(["fi", `fi-${language.flag}`], "class:list")} aria-hidden="true" data-astro-cid-3ef6ksr2></span> ${language.label} ${locale === language.code && renderTemplate`<span aria-hidden="true" data-astro-cid-3ef6ksr2>✓</span>`}</a>` : renderTemplate`<span class="language-unavailable" aria-disabled="true" data-astro-cid-3ef6ksr2><span${addAttribute(["fi", `fi-${language.flag}`], "class:list")} aria-hidden="true" data-astro-cid-3ef6ksr2></span> ${language.label}${locale === language.code && renderTemplate`<span aria-hidden="true" data-astro-cid-3ef6ksr2>✓</span>`}</span>`;
  })} </div> </details> <a class="button button-small button-orange nav-cta"${addAttribute(quoteHref, "href")} data-astro-cid-3ef6ksr2>Request a Quote <span data-astro-cid-3ef6ksr2>↗</span></a> <button class="menu-toggle" type="button" data-menu-toggle aria-controls="mobile-navigation" aria-expanded="false" aria-label="Toggle navigation" data-astro-cid-3ef6ksr2><i data-astro-cid-3ef6ksr2></i><i data-astro-cid-3ef6ksr2></i><i data-astro-cid-3ef6ksr2></i></button> </div> <button class="mobile-menu-overlay" type="button" data-menu-overlay aria-label="Close navigation" tabindex="-1" hidden data-astro-cid-3ef6ksr2></button> <nav class="mobile-nav" id="mobile-navigation" data-mobile-menu aria-label="Mobile navigation" data-astro-cid-3ef6ksr2> <details class="mobile-capability-group" data-astro-cid-3ef6ksr2> <summary class="mobile-capability-toggle" data-astro-cid-3ef6ksr2>Capabilities <span aria-hidden="true" data-astro-cid-3ef6ksr2></span></summary> <div class="mobile-capability-links" id="mobile-capability-links" aria-label="Capabilities submenu" data-astro-cid-3ef6ksr2> <a href="/services/" data-astro-cid-3ef6ksr2>All Capabilities</a> <a href="/services/cnc-machining/" data-astro-cid-3ef6ksr2>CNC Machining</a> <a href="/services/cnc-milling/" data-astro-cid-3ef6ksr2>CNC Milling</a> <a href="/services/cnc-milling/#three-axis" data-astro-cid-3ef6ksr2>3-Axis CNC Machining</a> <a href="/services/cnc-milling/#three-plus-two" data-astro-cid-3ef6ksr2>3+2 CNC Milling</a> <a href="/services/cnc-milling/#five-axis" data-astro-cid-3ef6ksr2>5-Axis CNC Machining</a> <a href="/services/cnc-turning/" data-astro-cid-3ef6ksr2>CNC Turning</a> <a href="/services/secondary-processes/" data-astro-cid-3ef6ksr2>Secondary Processes</a> <a href="/services/production/" data-astro-cid-3ef6ksr2>OEM &amp; Low-Volume Production</a> </div> </details> <details class="mobile-material-group" data-astro-cid-3ef6ksr2> <summary class="mobile-material-toggle" data-astro-cid-3ef6ksr2>Materials <span aria-hidden="true" data-astro-cid-3ef6ksr2></span></summary> <div class="mobile-capability-links" aria-label="Materials submenu" data-astro-cid-3ef6ksr2>${materialLinks.map((item) => renderTemplate`<a${addAttribute(item.href, "href")} data-astro-cid-3ef6ksr2>${item.label}</a>`)}</div> </details> <a href="/machined-parts/" data-astro-cid-3ef6ksr2>Machined Parts</a><a href="/industries/" data-astro-cid-3ef6ksr2>Industries</a><a href="/quality/" data-astro-cid-3ef6ksr2>Quality</a><a href="/about/" data-astro-cid-3ef6ksr2>About</a><a class="button button-small button-orange mobile-nav-cta"${addAttribute(quoteHref, "href")} data-astro-cid-3ef6ksr2>Request a Quote <span aria-hidden="true" data-astro-cid-3ef6ksr2>↗</span></a> </nav> </header> ${renderScript($$result, "C:/Users/samla/Documents/belaroprecision/src/components/Header.astro?astro&type=script&index=0&lang.ts")} `;
}, "C:/Users/samla/Documents/belaroprecision/src/components/Header.astro", void 0);

const $$Astro = createAstro("https://belaroprecision.com");
const $$Footer = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$Footer;
  const { quoteHref = "/contact/", locale = "en-us" } = Astro2.props;
  return renderTemplate`${maybeRenderHead()}<footer class="site-footer" data-astro-cid-sz7xmlte> <div class="container footer-grid" data-astro-cid-sz7xmlte> <div class="footer-brand" data-astro-cid-sz7xmlte><a class="brand brand-light" href="/" aria-label="Belaro Precision home" data-astro-cid-sz7xmlte><img class="brand-logo" src="/belaroprecision-logo.webp" width="80" height="56" alt="" data-astro-cid-sz7xmlte><span class="brand-copy" data-astro-cid-sz7xmlte><strong data-astro-cid-sz7xmlte>BELARO</strong><small data-astro-cid-sz7xmlte>PRECISION</small></span></a><p data-astro-cid-sz7xmlte>Precision Parts. Reliable Production.</p><p class="muted" data-astro-cid-sz7xmlte>CNC-machined components for industrial OEM manufacturers.</p></div> <div data-astro-cid-sz7xmlte><h4 data-astro-cid-sz7xmlte>Explore</h4><a href="/services/" data-astro-cid-sz7xmlte>CNC Capabilities</a><a href="/services/cnc-machining/" data-astro-cid-sz7xmlte>CNC Machining</a><a href="/services/cnc-milling/" data-astro-cid-sz7xmlte>CNC Milling</a><a href="/services/cnc-turning/" data-astro-cid-sz7xmlte>CNC Turning</a><a href="/services/secondary-processes/" data-astro-cid-sz7xmlte>Secondary Processes</a><a href="/services/production/" data-astro-cid-sz7xmlte>OEM Production</a>${materialLinks.map((item) => renderTemplate`<a${addAttribute(item.href, "href")} data-astro-cid-sz7xmlte>${item.label}</a>`)}<a href="/machined-parts/" data-astro-cid-sz7xmlte>Machined Parts</a><a href="/industries/" data-astro-cid-sz7xmlte>Industries</a><a href="/quality/" data-astro-cid-sz7xmlte>Quality</a><a href="/about/" data-astro-cid-sz7xmlte>About Belaro Precision</a><a${addAttribute(locale === "zh-cn" ? "/zh-cn/blog/" : "/blog/", "href")} data-astro-cid-sz7xmlte>${locale === "zh-cn" ? "\u535A\u5BA2" : "Blog"}</a></div> <div data-astro-cid-sz7xmlte><h4 data-astro-cid-sz7xmlte>Start a Project</h4><a${addAttribute(quoteHref, "href")} data-astro-cid-sz7xmlte>Request a Quote</a><a${addAttribute(`mailto:${site.email}`, "href")} data-astro-cid-sz7xmlte>${site.email}</a><a${addAttribute(site.whatsappUrl, "href")} target="_blank" rel="noopener noreferrer" data-astro-cid-sz7xmlte>WhatsApp: ${site.whatsapp}</a><span class="muted" data-astro-cid-sz7xmlte><strong data-astro-cid-sz7xmlte>Shenzhen Office</strong><br data-astro-cid-sz7xmlte>${site.location}</span><span class="muted" data-astro-cid-sz7xmlte><strong data-astro-cid-sz7xmlte>Dongguan CNC Factory</strong><br data-astro-cid-sz7xmlte>${site.factoryLocation}</span><span class="muted" data-astro-cid-sz7xmlte>Drawing-based enquiries welcome</span></div> </div> <div class="container footer-bottom" data-astro-cid-sz7xmlte><span data-astro-cid-sz7xmlte>© <span data-year data-astro-cid-sz7xmlte></span> Belaro Precision. All rights reserved.</span><nav class="footer-policies" aria-label="Website policies" data-astro-cid-sz7xmlte><a href="/privacy-policy/" data-astro-cid-sz7xmlte>Privacy Policy</a><a href="/cookie-policy/" data-astro-cid-sz7xmlte>Cookie Policy</a><a href="/terms-of-use/" data-astro-cid-sz7xmlte>Terms of Use</a><button type="button" data-ad-preferences-open hidden data-astro-cid-sz7xmlte>Advertising preferences</button></nav></div> </footer> `;
}, "C:/Users/samla/Documents/belaroprecision/src/components/Footer.astro", void 0);

export { $$BaseLayout as $, $$Header as a, $$Footer as b, site as c, gravityForms as g, materialPages as m, siteBusinessPaths as s };
