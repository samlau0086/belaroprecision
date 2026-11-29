import { defineConfig } from 'astro/config';
import { readFile, writeFile } from 'node:fs/promises';
import { buildMarkdown } from './scripts/agent-markdown.mjs';

const site = 'https://belaroprecision.com';

export default defineConfig({
  site,
  output: 'static',
  integrations: [{
    name: 'belaro-sitemap',
    hooks: {
      'astro:build:done': async ({ pages, dir }) => {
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
