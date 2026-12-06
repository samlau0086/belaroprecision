import { defineConfig } from 'astro/config';
import { readFile, writeFile } from 'node:fs/promises';
import { buildMarkdown } from './scripts/agent-markdown.mjs';
import { parseHTML } from 'linkedom';
import siteTranslations from './src/data/site-zh-cn.generated.json' with { type: 'json' };

const site = 'https://belaroprecision.com';

export default defineConfig({
  site,
  output: 'static',
  integrations: [{
    name: 'belaro-sitemap',
    hooks: {
      'astro:build:done': async ({ pages, dir }) => {
        // 静态构建后翻译中文业务页；脚本、样式、代码及表单提交值保持原样。
        for (const { pathname } of pages) {
          if (!pathname.startsWith('/zh-cn/') && pathname !== '/zh-cn/') continue;
          const url = new URL(pathname, site);
          const file = new URL(`.${url.pathname.replace(/\/?$/, '/')}index.html`, dir);
          const html = await readFile(file, 'utf8');
          const { document } = parseHTML(html);
          document.documentElement?.setAttribute('lang', 'zh-CN');
          const ignored = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'PATH', 'CODE', 'TEXTAREA', 'OPTION']);
          const walker = document.createTreeWalker(document, 4);
          let node;
          while ((node = walker.nextNode())) {
            if (ignored.has(node.parentElement?.tagName) || node.parentElement?.closest('script,style,code,textarea,select')) continue;
            const key = node.data.trim();
            if (siteTranslations[key]) node.data = node.data.replace(key, siteTranslations[key]);
          }
          for (const element of document.querySelectorAll('*')) {
            if (ignored.has(element.tagName) || element.closest('script,style,code,textarea,select')) continue;
            for (const attribute of ['title', 'alt', 'aria-label', 'placeholder']) {
              const value = element.getAttribute(attribute);
              if (value && siteTranslations[value.trim()]) element.setAttribute(attribute, siteTranslations[value.trim()]);
            }
            if (element.hasAttribute('href')) {
              const href = element.getAttribute('href');
              if (href?.startsWith('/') && !href.startsWith('/zh-cn/') && !href.startsWith('/wp-content/') && !element.closest('.language-switcher')) {
                element.setAttribute('href', `/zh-cn${href === '/' ? '/' : href}`);
              }
            }
          }
          for (const element of document.querySelectorAll('title,meta[name="description"],meta[property="og:title"],meta[property="og:description"]')) {
            const value = element.tagName === 'META' ? element.getAttribute('content') : element.textContent;
            if (value && siteTranslations[value.trim()]) {
              if (element.tagName === 'META') element.setAttribute('content', siteTranslations[value.trim()]);
              else element.textContent = siteTranslations[value.trim()];
            }
          }
          const sourcePath = pathname.replace(/^\/zh-cn(?=\/|$)/, '') || '/';
          const canonical = document.querySelector('link[rel="canonical"]');
          if (canonical) canonical.setAttribute('href', new URL(pathname, site).href);
          const head = document.querySelector('head');
          if (head && !document.querySelector('link[rel="alternate"][hreflang="en-US"]')) {
            for (const [locale, href] of [['en-US', sourcePath], ['zh-CN', pathname], ['x-default', sourcePath]]) {
              const link = document.createElement('link');
              link.setAttribute('rel', 'alternate');
              link.setAttribute('hreflang', locale);
              link.setAttribute('href', new URL(href, site).href);
              head.appendChild(link);
            }
          }
          const ogUrl = document.querySelector('meta[property="og:url"]');
          if (ogUrl) ogUrl.setAttribute('content', new URL(pathname, site).href);
          const ogLocale = document.querySelector('meta[property="og:locale"]');
          if (ogLocale) ogLocale.setAttribute('content', 'zh_CN');
          await writeFile(file, `<!doctype html>\n${document.toString()}`, 'utf8');
        }
        await buildMarkdown(pages, dir, site);
        const indexable = await Promise.all(pages.map(async ({ pathname }) => {
          if (/^\/?(?:blog\/article(?:\/|$)|404(?:\.html|\/|$))/.test(pathname)) return null;
          const url = new URL(pathname, site);
          const html = await readFile(new URL(`.${url.pathname.replace(/\/?$/, '/')}index.html`, dir), 'utf8');
          // 空语言列表使用 noindex，不加入站点地图。
          return /<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html) ? null : url.href;
        }));
        const urls = [...new Set(indexable.filter(Boolean))].sort();
        const entries = urls.map(url => `  <url><loc>${url.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;')}</loc></url>`).join('\n');
        await writeFile(new URL('sitemap.xml', dir), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`);
      },
    },
  }],
});
