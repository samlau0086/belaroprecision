import { b as createAstro, c as createComponent, m as maybeRenderHead, e as addAttribute, a as renderTemplate, d as renderScript, r as renderComponent, F as Fragment, u as unescapeHTML } from './astro/server_tSfdpAfE.mjs';
import 'piccolore';
import { p as plainText, a as blogCopy, f as articleBreadcrumbCategory, e as articlePath, c as blogIndexPath, d as categoryPath, $ as $$BlogLanguageSwitch, h as htmlLanguage } from './blog_CaZPIYud.mjs';
import { $ as $$BaseLayout, g as gravityForms, a as $$Header, b as $$Footer } from './Footer_eqBceQOO.mjs';
import { parseHTML } from 'linkedom';
import 'clsx';
/* empty css                          */
/* empty css                          */

// 仅处理列表项开头的状态标记；不改写正文、链接或嵌套列表。
function formatBlogChecklists(root) {
  for (const item of root.querySelectorAll('li')) {
    if (item.querySelector(':scope > .blog-checklist-box')) continue;
    const nodes = [];
    const collect = parent => {
      for (const node of parent.childNodes) {
        if (node.nodeType === 3) nodes.push(node);
        else if (node.nodeType === 1) {
          if (!['P', 'STRONG', 'EM', 'B', 'I', 'A', 'SPAN'].includes(node.tagName)) return false;
          if (collect(node) === false) return false;
        }
      }
      return true;
    };
    collect(item);
    const prefix = nodes.map(node => node.textContent).join('');
    const marker = prefix.match(/^\s*(?:\[([ xX])\]|([☐☑☒]))(?:\s+|$)/u);
    if (!marker) continue;
    const checked = /[xX]/.test(marker[1] || '') || ['☑', '☒'].includes(marker[2]);
    let remaining = marker[0].length;
    for (const node of nodes) {
      const length = node.textContent.length;
      node.textContent = node.textContent.slice(remaining);
      remaining = Math.max(0, remaining - length);
      if (!remaining) break;
    }
    const box = item.ownerDocument.createElement('span');
    box.className = 'blog-checklist-box';
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', checked ? 'Checked' : 'Unchecked');
    box.setAttribute('lang', 'en');
    box.textContent = checked ? '✓' : '';
    item.classList.add('blog-checklist-item');
    item.setAttribute('data-checked', String(checked));
    item.insertBefore(box, item.firstChild);
  }
}

// 构建期也清理 CMS 正文，避免将第三方可执行内容写入静态 HTML。
function sanitizeBlogHtml(source, origin = 'https://belaroprecision.com') {
  const { document } = parseHTML('<!doctype html><html><body></body></html>');
  document.body.innerHTML = String(source || '');
  const allowed = new Set('A BLOCKQUOTE BR CODE DEL DIV EM FIGCAPTION FIGURE H2 H3 H4 H5 H6 HR IMG LI OL P PRE S STRONG SUB SUP TABLE TBODY TD TFOOT TH THEAD TR U UL'.split(' '));
  const blocked = new Set('BUTTON EMBED FORM IFRAME INPUT MATH OBJECT SCRIPT STYLE SVG TEMPLATE'.split(' '));
  const attributes = new Set('alt colspan height href rel rowspan src target title width'.split(' '));
  for (const element of [...document.body.querySelectorAll('*')]) {
    if (!allowed.has(element.tagName)) {
      if (blocked.has(element.tagName)) element.remove();
      else element.replaceWith(...element.childNodes);
      continue;
    }
    for (const attribute of [...element.attributes]) {
      if (!attributes.has(attribute.name.toLowerCase())) element.removeAttribute(attribute.name);
    }
    for (const name of ['href', 'src']) {
      if (!element.hasAttribute(name)) continue;
      try {
        const url = new URL(element.getAttribute(name), origin);
        const protocols = name === 'href' ? ['http:', 'https:', 'mailto:', 'tel:'] : ['http:', 'https:'];
        if (!protocols.includes(url.protocol)) element.removeAttribute(name);
      } catch { element.removeAttribute(name); }
    }
    if (element.tagName === 'A') element.setAttribute('rel', 'noopener noreferrer');
    if (element.tagName === 'IMG') element.setAttribute('loading', 'lazy');
  }
  formatBlogChecklists(document.body);
  return document.body.innerHTML;
}

const $$Astro$3 = createAstro("https://belaroprecision.com");
const $$FixedBackground = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro$3, $$props, $$slots);
  Astro2.self = $$FixedBackground;
  const { block, locale = "en-us" } = Astro2.props;
  const option = (value) => Array.isArray(value) ? value[0] : value;
  const safeUrl = (value, asset = false) => {
    if (!value?.trim()) return void 0;
    try {
      const url = new URL(value, Astro2.site || "https://belaroprecision.com");
      return (asset ? ["http:", "https:"] : ["http:", "https:", "mailto:", "tel:"]).includes(url.protocol) ? value : void 0;
    } catch {
      return void 0;
    }
  };
  const height = Number(block.minHeight);
  const minHeight = Number.isFinite(height) && height >= 100 && height <= 2e3 ? height : 480;
  const backgroundUrl = safeUrl(block.backgroundImage?.node?.sourceUrl, true);
  const isDocument = option(block.buttonType) === "document";
  const buttonUrl = safeUrl(isDocument ? block.document?.node?.mediaItemUrl : block.link?.url, isDocument);
  const buttonLabel = block.buttonLabel?.trim() || (isDocument ? locale === "zh-cn" ? "\u4E0B\u8F7D\u6587\u6863" : "Download document" : block.link?.title?.trim());
  const newTab = !isDocument && block.link?.target === "_blank";
  return renderTemplate`${maybeRenderHead()}<section${addAttribute(["fixed-background", { "fixed-background--wide": option(block.width) === "wide", "fixed-background--full-width": option(block.width) === "full_width" }], "class:list")}${addAttribute({ minHeight: `${minHeight}px`, "--fixed-background-image": backgroundUrl ? `url(${JSON.stringify(backgroundUrl)})` : void 0 }, "style")} data-astro-cid-y5om3dbb> <div class="fixed-background__content" data-astro-cid-y5om3dbb> ${block.heading && renderTemplate`<h2 data-astro-cid-y5om3dbb>${block.heading}</h2>`} ${block.description && renderTemplate`<p data-astro-cid-y5om3dbb>${block.description}</p>`} ${buttonUrl && buttonLabel && renderTemplate`<a class="fixed-background__button"${addAttribute(buttonUrl, "href")}${addAttribute(newTab ? "_blank" : void 0, "target")}${addAttribute(newTab ? "noopener noreferrer" : void 0, "rel")} data-astro-cid-y5om3dbb> ${buttonLabel} </a>`} </div> </section> ${renderScript($$result, "C:/Users/samla/Documents/belaroprecision/src/components/FixedBackground.astro?astro&type=script&index=0&lang.ts")} `;
}, "C:/Users/samla/Documents/belaroprecision/src/components/FixedBackground.astro", void 0);

const $$Astro$2 = createAstro("https://belaroprecision.com");
const $$BlogHero = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro$2, $$props, $$slots);
  Astro2.self = $$BlogHero;
  const { block } = Astro2.props;
  const option = (value) => Array.isArray(value) ? value[0] : value;
  const safeUrl = (value, image = false) => {
    if (typeof value !== "string" || !value.trim()) return void 0;
    try {
      const url = new URL(value, Astro2.site || "https://belaroprecision.com");
      return (image ? ["http:", "https:"] : ["http:", "https:", "mailto:", "tel:"]).includes(url.protocol) ? value : void 0;
    } catch {
      return void 0;
    }
  };
  const height = Number(block.minHeight);
  const minHeight = Number.isFinite(height) && height >= 100 && height <= 2e3 ? height : 560;
  const imageUrl = safeUrl(block.backgroundImage?.node?.sourceUrl, true);
  const actions = [block.link, block.secondaryLink].map((link, index) => ({
    url: safeUrl(link?.url),
    title: link?.title?.trim(),
    newTab: link?.target === "_blank",
    secondary: index === 1
  }));
  return renderTemplate`${maybeRenderHead()}<section${addAttribute(["blog-hero", { "blog-hero--full-width": option(block.width) === "full_width" }], "class:list")}${addAttribute({ minHeight: `${minHeight}px` }, "style")} data-astro-cid-ffijqjw4> ${imageUrl && renderTemplate`<img class="blog-hero__background"${addAttribute(imageUrl, "src")} alt="" aria-hidden="true" decoding="async" data-astro-cid-ffijqjw4>`} <div class="blog-hero__inner" data-astro-cid-ffijqjw4> <div class="blog-hero__content" data-astro-cid-ffijqjw4> ${block.label && renderTemplate`<p class="blog-hero__label" data-astro-cid-ffijqjw4>${block.label}</p>`} ${(block.heading || block.text) && renderTemplate`<h2 data-astro-cid-ffijqjw4>${block.heading}${block.text && renderTemplate`<span data-astro-cid-ffijqjw4>${block.text}</span>`}</h2>`} ${block.description && renderTemplate`<p class="blog-hero__description" data-astro-cid-ffijqjw4>${block.description}</p>`} ${actions.some((action) => action.url && action.title) && renderTemplate`<div class="blog-hero__actions" data-astro-cid-ffijqjw4> ${actions.map((action) => action.url && action.title && renderTemplate`<a${addAttribute(["blog-hero__button", { "blog-hero__button--secondary": action.secondary }], "class:list")}${addAttribute(action.url, "href")}${addAttribute(action.newTab ? "_blank" : void 0, "target")}${addAttribute(action.newTab ? "noopener noreferrer" : void 0, "rel")} data-astro-cid-ffijqjw4> ${action.title}<span aria-hidden="true" data-astro-cid-ffijqjw4>${action.secondary ? "\u2193" : "\u2197"}</span> </a>`)} </div>`} </div> </div> </section> `;
}, "C:/Users/samla/Documents/belaroprecision/src/components/BlogHero.astro", void 0);

const $$Astro$1 = createAstro("https://belaroprecision.com");
const $$BlogContentBlocks = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro$1, $$props, $$slots);
  Astro2.self = $$BlogContentBlocks;
  const { blocks = [], locale = "en-us" } = Astro2.props;
  const option = (value) => Array.isArray(value) ? value[0] : value;
  const safeUrl = (value, image = false) => {
    if (typeof value !== "string" || !value.trim()) return void 0;
    try {
      const url = new URL(value, "https://belaroprecision.com");
      return (image ? ["http:", "https:"] : ["http:", "https:", "mailto:", "tel:"]).includes(url.protocol) ? value : void 0;
    } catch {
      return void 0;
    }
  };
  const knownTypes = new Set(["RichText", "Heading", "Image", "MediaText", "Callout", "SpecTable", "CallToAction", "FixedBackground", "Hero"].map((type) => `ArticleContentContentBlocks${type}Layout`));
  for (const block of blocks) {
    if (!knownTypes.has(block?.__typename)) console.warn(`\u672A\u77E5\u7684\u6587\u7AE0\u5185\u5BB9\u6A21\u5757: ${block?.__typename || "\u672A\u63D0\u4F9B\u7C7B\u578B"}`);
  }
  return renderTemplate`${blocks.map((block) => {
    const type = block?.__typename;
    const image = block?.image?.node;
    const imageUrl = safeUrl(image?.sourceUrl, true);
    const linkUrl = safeUrl(block?.link?.url);
    const headingLevel = option(block?.level) === "h3" ? "h3" : "h2";
    const Heading = headingLevel;
    const width = option(block.width);
    const widthClass = width === "wide" ? "article-block--wide" : width === "full_width" ? "article-block--full-width" : void 0;
    return renderTemplate`${renderComponent($$result, "Fragment", Fragment, { "data-astro-cid-b3plzodp": true }, { "default": ($$result2) => renderTemplate`${type === "ArticleContentContentBlocksHeroLayout" && renderTemplate`${renderComponent($$result2, "BlogHero", $$BlogHero, { "block": block, "data-astro-cid-b3plzodp": true })}`}${type === "ArticleContentContentBlocksFixedBackgroundLayout" && renderTemplate`${renderComponent($$result2, "FixedBackground", $$FixedBackground, { "block": block, "locale": locale, "data-astro-cid-b3plzodp": true })}`}${type === "ArticleContentContentBlocksRichTextLayout" && renderTemplate`${maybeRenderHead()}<div${addAttribute(["rich-text", "article-block", widthClass], "class:list")} data-astro-cid-b3plzodp>${unescapeHTML(sanitizeBlogHtml(block.content))}</div>`}${type === "ArticleContentContentBlocksHeadingLayout" && renderTemplate`${renderComponent($$result2, "Heading", Heading, { "class:list": ["article-block", widthClass], "data-astro-cid-b3plzodp": true }, { "default": ($$result3) => renderTemplate`${block.text}` })}`}${type === "ArticleContentContentBlocksImageLayout" && imageUrl && renderTemplate`<figure${addAttribute(["article-image", { wide: option(block.width) === "wide", "article-image--full-width": option(block.width) === "full_width" }], "class:list")} data-astro-cid-b3plzodp><img${addAttribute(imageUrl, "src")}${addAttribute(image?.altText || "", "alt")} loading="lazy" data-astro-cid-b3plzodp>${block.caption && renderTemplate`<figcaption data-astro-cid-b3plzodp>${block.caption}</figcaption>`}</figure>`}${type === "ArticleContentContentBlocksMediaTextLayout" && renderTemplate`<section${addAttribute(["media-text", "article-block", widthClass, { reverse: option(block.imagePosition) === "right" }], "class:list")} data-astro-cid-b3plzodp>${imageUrl && renderTemplate`<img${addAttribute(imageUrl, "src")}${addAttribute(image?.altText || "", "alt")} loading="lazy" data-astro-cid-b3plzodp>`}<div data-astro-cid-b3plzodp>${block.heading && renderTemplate`<h2 data-astro-cid-b3plzodp>${block.heading}</h2>`}<div data-astro-cid-b3plzodp>${unescapeHTML(sanitizeBlogHtml(block.content))}</div></div></section>`}${type === "ArticleContentContentBlocksCalloutLayout" && renderTemplate`<aside${addAttribute(["callout", "article-block", widthClass], "class:list")} data-astro-cid-b3plzodp>${option(block.variant) === "quote" ? renderTemplate`<blockquote data-astro-cid-b3plzodp>${block.content}</blockquote>` : renderTemplate`<p data-astro-cid-b3plzodp>${block.content}</p>`}${block.attribution && renderTemplate`<p class="attribution" data-astro-cid-b3plzodp>${block.attribution}</p>`}</aside>`}${type === "ArticleContentContentBlocksSpecTableLayout" && renderTemplate`<div${addAttribute(["spec-table", "article-block", widthClass], "class:list")} data-astro-cid-b3plzodp>${block.heading && renderTemplate`<h2 data-astro-cid-b3plzodp>${block.heading}</h2>`}<table data-astro-cid-b3plzodp><tbody data-astro-cid-b3plzodp>${(block.rows || []).map((row) => renderTemplate`<tr data-astro-cid-b3plzodp><th scope="row" data-astro-cid-b3plzodp>${row.label}</th><td data-astro-cid-b3plzodp>${row.value}</td></tr>`)}</tbody></table></div>`}${type === "ArticleContentContentBlocksCallToActionLayout" && renderTemplate`<section${addAttribute(["article-cta", "article-block", widthClass], "class:list")} data-astro-cid-b3plzodp>${block.heading && renderTemplate`<h2 data-astro-cid-b3plzodp>${block.heading}</h2>`}${block.description && renderTemplate`<p data-astro-cid-b3plzodp>${block.description}</p>`}${linkUrl && block.link?.title && renderTemplate`<a${addAttribute(linkUrl, "href")}${addAttribute(block.link.target === "_blank" ? "_blank" : void 0, "target")}${addAttribute(block.link.target === "_blank" ? "noopener noreferrer" : void 0, "rel")} data-astro-cid-b3plzodp>${block.link.title}</a>`}</section>`}` })}`;
  })}`;
}, "C:/Users/samla/Documents/belaroprecision/src/components/BlogContentBlocks.astro", void 0);

const $$Astro = createAstro("https://belaroprecision.com");
const $$BlogArticle = createComponent(async ($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$BlogArticle;
  const endpoint = gravityForms.graphqlUrl;
  const { post, locale = "en-us", alternates = [] } = Astro2.props;
  const copy = blogCopy[locale];
  const title = post ? plainText(post.title) : copy.article;
  const image = post?.featuredImage?.node;
  const imageUrl = image && /^https?:\/\//i.test(image.sourceUrl) ? image.sourceUrl : void 0;
  const blocks = post?.articleContent?.contentBlocks;
  const breadcrumbCategory = articleBreadcrumbCategory(post?.categories?.nodes);
  return renderTemplate`${renderComponent($$result, "BaseLayout", $$BaseLayout, { "lang": htmlLanguage(locale), "alternates": alternates, "title": `${title} | Belaro Precision`, "canonical": post ? new URL(articlePath(post.slug, locale), Astro2.site).href : void 0, "description": post ? plainText(post.excerpt).slice(0, 160) : copy.description, "data-astro-cid-ieykbxho": true }, { "default": async ($$result2) => renderTemplate` ${renderComponent($$result2, "Header", $$Header, { "alternates": alternates, "data-astro-cid-ieykbxho": true })} ${maybeRenderHead()}<main class="article-page" data-article-root${addAttribute(locale, "data-locale")}${addAttribute(post?.databaseId, "data-post-id")}${addAttribute(endpoint, "data-endpoint")}${addAttribute(Boolean(post), "data-prerendered")}${addAttribute(gravityForms.turnstileSiteKey, "data-turnstile-sitekey")} data-astro-cid-ieykbxho> <div class="article-shell" data-astro-cid-ieykbxho> <p class="article-status" data-article-status role="status" aria-live="polite" data-astro-cid-ieykbxho>${post ? "" : locale === "zh-cn" ? "\u6B63\u5728\u52A0\u8F7D\u6587\u7AE0\u2026" : "Loading article..."}</p> </div> <article data-article${addAttribute(!post, "hidden")} data-astro-cid-ieykbxho> <header class="blog-heading" data-astro-cid-ieykbxho> <div class="heading-inner" data-astro-cid-ieykbxho> <nav class="blog-breadcrumb"${addAttribute(copy.breadcrumb, "aria-label")} data-astro-cid-ieykbxho> <a href="/" data-astro-cid-ieykbxho>${copy.home}</a><span aria-hidden="true" data-astro-cid-ieykbxho>/</span><a${addAttribute(blogIndexPath(locale), "href")} data-astro-cid-ieykbxho>${copy.blog}</a><span data-breadcrumb-category${addAttribute(!breadcrumbCategory, "hidden")} data-astro-cid-ieykbxho><span aria-hidden="true" data-astro-cid-ieykbxho>/</span> <a${addAttribute(breadcrumbCategory ? categoryPath(breadcrumbCategory.slug, locale) : void 0, "href")} data-astro-cid-ieykbxho>${breadcrumbCategory?.name}</a></span><span aria-hidden="true" data-astro-cid-ieykbxho>/</span><span aria-current="page" data-astro-cid-ieykbxho>${copy.article}</span> </nav> ${renderComponent($$result2, "BlogLanguageSwitch", $$BlogLanguageSwitch, { "locale": locale, "alternates": alternates, "data-astro-cid-ieykbxho": true })} <p class="blog-eyebrow" data-article-categories data-astro-cid-ieykbxho>${post?.categories?.nodes?.map((category) => category.name).join(" \xB7 ") || copy.journal}</p> <h1 data-article-title data-astro-cid-ieykbxho>${post ? title : ""}</h1> <time class="blog-intro" data-article-date${addAttribute(post?.date, "datetime")} data-astro-cid-ieykbxho>${post?.date ? new Intl.DateTimeFormat(htmlLanguage(locale), { dateStyle: "long" }).format(new Date(post.date)) : ""}</time> </div> </header> <div class="article-shell article-body" data-astro-cid-ieykbxho> <img class="article-featured" data-article-image${addAttribute(imageUrl, "src")}${addAttribute(image?.altText || "", "alt")}${addAttribute(!imageUrl, "hidden")} data-astro-cid-ieykbxho> <div class="article-content" data-article-content data-astro-cid-ieykbxho> ${Array.isArray(blocks) && blocks.length > 0 ? renderTemplate`${renderComponent($$result2, "BlogContentBlocks", $$BlogContentBlocks, { "blocks": blocks, "locale": locale, "data-astro-cid-ieykbxho": true })}` : renderTemplate`<div data-astro-cid-ieykbxho>${unescapeHTML(post ? sanitizeBlogHtml(post.content) : "")}</div>`} </div> </div> </article> <div class="article-shell" data-astro-cid-ieykbxho> <section class="comments-section" data-comments-section hidden aria-labelledby="comments-title" data-astro-cid-ieykbxho> <div class="comments-heading" data-astro-cid-ieykbxho> <div data-astro-cid-ieykbxho><p class="section-label" data-astro-cid-ieykbxho>${copy.discussion}</p><h2 id="comments-title" data-astro-cid-ieykbxho>${copy.comments}</h2></div> <span data-comment-count data-astro-cid-ieykbxho></span> </div> <p class="comments-empty" data-comments-empty hidden data-astro-cid-ieykbxho>${copy.noComments}</p> <p class="voting-status" data-voting-status role="status" data-astro-cid-ieykbxho></p> <div class="comments-list" data-comments-list data-astro-cid-ieykbxho></div> <form class="comment-form" data-comment-form data-astro-cid-ieykbxho> <div class="comment-form-heading" data-astro-cid-ieykbxho> <div data-astro-cid-ieykbxho><p class="section-label" data-astro-cid-ieykbxho>${copy.join}</p><h3 data-form-title data-astro-cid-ieykbxho>${copy.leave}</h3></div> <button class="cancel-reply" type="button" data-cancel-reply hidden data-astro-cid-ieykbxho>${copy.cancel}</button> </div> <input type="hidden" name="parent" value="" data-astro-cid-ieykbxho> <div class="comment-fields" data-astro-cid-ieykbxho> <label data-astro-cid-ieykbxho>${copy.name}<input name="author" type="text" autocomplete="name" maxlength="80" required data-astro-cid-ieykbxho></label> <label data-astro-cid-ieykbxho>${copy.email}<input name="authorEmail" type="email" autocomplete="email" maxlength="200" required data-astro-cid-ieykbxho></label> </div> <label data-astro-cid-ieykbxho>${copy.comment}<textarea name="content" rows="6" maxlength="5000" required data-astro-cid-ieykbxho></textarea></label> <p class="form-note" data-astro-cid-ieykbxho>${copy.note}</p> <div data-comment-turnstile data-astro-cid-ieykbxho></div> <p class="form-status" data-form-status role="status" aria-live="polite" data-astro-cid-ieykbxho></p> <button class="submit-comment" type="submit" data-astro-cid-ieykbxho>${copy.submit}</button> </form> </section> </div> </main> ${renderComponent($$result2, "Footer", $$Footer, { "locale": locale, "data-astro-cid-ieykbxho": true })} ` })} ${renderScript($$result, "C:/Users/samla/Documents/belaroprecision/src/components/BlogArticle.astro?astro&type=script&index=0&lang.ts")} `;
}, "C:/Users/samla/Documents/belaroprecision/src/components/BlogArticle.astro", void 0);

export { $$BlogArticle as $ };
