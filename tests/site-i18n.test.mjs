import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseHTML } from 'linkedom';
import { siteBusinessPaths } from '../src/lib/site-paths.mjs';

test('英文原文通过统一中文映射词典翻译', async () => {
  const localeRoot = join(process.cwd(), 'src', 'locales', 'en');
  const commonEn = JSON.parse(await readFile(join(localeRoot, 'common.json'), 'utf8'));
  const translations = JSON.parse(await readFile(join(process.cwd(), 'src', 'data', 'site-zh-cn.generated.json'), 'utf8'));
  const flatten = value => Object.values(value).flatMap(child => child && typeof child === 'object' ? flatten(child) : [child]);
  assert.equal(typeof translations['English'], 'string');
  assert.ok(Object.values(translations).length > 1000);
  assert.ok(flatten(commonEn).some(value => typeof value === 'string' && translations[value]));
  assert.equal(
    translations['Focused on the parts behind[[em_0]]your products.[[/em_0]]'],
    '聚焦于您产品背后的[[em_0]]部件。[[/em_0]]',
  );
  const aboutPage = await readFile(join(process.cwd(), 'src', 'pages', 'about', 'index.astro'), 'utf8');
  assert.match(aboutPage, /formatted\('Focused on the parts behind\[\[em_0\]\]your products\.\[\[\/em_0\]\]'\)/);
  assert.match(aboutPage, /approachHeading\.before\}<em>\{approachHeading\.emphasis/);
  assert.match(aboutPage, /companyHeading\.before\}<br \/>\{companyHeading\.middle/);
  assert.equal(
    translations['The company[[br]]behind [[em_0]]Belaro Precision.[[/em_0]]'],
    '公司[[br]]背后的[[em_0]]Belaro Precision.[[/em_0]]',
  );
});

test('页面语言转换使用原文映射，构建时处理静态 HTML', async () => {
  const source = await readFile(join(process.cwd(), 'src', 'lib', 'page-i18n.ts'), 'utf8');
  assert.match(source, /import\.meta\.glob\('\.\.\/locales\/\*\*\/\*\.json'/);
  assert.match(source, /siteTranslations/);
  assert.match(source, /localizeHref/);
  assert.match(source, /Array\.isArray\(value\)/);
  const config = await readFile(join(process.cwd(), 'astro.config.mjs'), 'utf8');
  assert.match(config, /parseHTML/);
  assert.match(config, /siteTranslations\[key\]/);
  assert.match(config, /translateFormattedText/);
  assert.match(config, /replaceChildren\(fragment\)/);
  await assert.rejects(readFile(join(process.cwd(), 'src', 'middleware.ts'), 'utf8'), { code: 'ENOENT' });
  await assert.rejects(readFile(join(process.cwd(), 'src', 'lib', 'site-html-i18n.mjs'), 'utf8'), { code: 'ENOENT' });
});

function verifyPage(html, path) {
  const { document } = parseHTML(html);
  assert.equal(document.documentElement.getAttribute('lang'), 'zh-CN', path);
  assert.match(document.querySelector('main').textContent, /[\u4e00-\u9fff]/, `${path} 中文正文`);
  assert.match(document.querySelector('title').textContent, /[\u4e00-\u9fff]/, `${path} 中文标题`);
  const englishPath = path.replace(/^\/zh-cn/, '') || '/';
  assert.equal(document.querySelector('.language-switcher a[lang="en-US"]').getAttribute('href'), englishPath);
  assert.equal(document.querySelector('.language-switcher a[lang="zh-CN"]').getAttribute('href'), path);
  assert.equal(document.querySelector('.site-header .brand').getAttribute('href'), '/zh-cn/');
  assert.equal(document.querySelector('.site-footer .brand').getAttribute('href'), '/zh-cn/');
  assert.equal(document.querySelector('link[rel="canonical"]').getAttribute('href'), `https://belaroprecision.com${path}`);
  assert.ok(document.querySelector('link[hreflang="en-US"]'));
  assert.equal(document.querySelector('meta[property="og:locale"]').getAttribute('content'), 'zh_CN');
  assert.equal(document.querySelector('.brand-logo').getAttribute('src'), '/belaroprecision-logo.webp');
  for (const a of document.querySelectorAll('a[href]')) {
    if (a.closest('.language-switcher')) continue;
    const href = a.getAttribute('href');
    if (href.startsWith('/')) assert.ok(!siteBusinessPaths.includes(href.split(/[?#]/)[0]), `${path} 遗留英文业务链接 ${href}`);
  }
  return document;
}

test('开发服务器与静态构建：全部 21 个中文业务路由及桌面/手机切换', { timeout: 180_000 }, async t => {
  const fixture = createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ data: { posts: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } }, categories: { nodes: [] } } }));
  });
  await new Promise(resolve => fixture.listen(0, '127.0.0.1', resolve));
  const output = await mkdtemp(join(tmpdir(), 'belaro-site-i18n-'));
  const env = { ...process.env, PUBLIC_GRAPHQL_URL: `http://127.0.0.1:${fixture.address().port}/graphql` };
  const portProbe = createServer();
  await new Promise(resolve => portProbe.listen(0, '127.0.0.1', resolve));
  const devPort = portProbe.address().port;
  await new Promise(resolve => portProbe.close(resolve));
  const dev = spawn(process.execPath, ['node_modules/astro/astro.js', 'dev', '--host', '127.0.0.1', '--port', String(devPort)], { env });
  let log = '';
  dev.stdout.on('data', chunk => { log += chunk; });
  dev.stderr.on('data', chunk => { log += chunk; });
  let browser;
  try {
    const base = `http://127.0.0.1:${devPort}`;
    let ready = false;
    for (let i = 0; i < 90; i++) {
      try { if ((await fetch(base)).ok) { ready = true; break; } } catch {}
      if (dev.exitCode !== null) break;
      await new Promise(resolve => setTimeout(resolve, 300));
    }
    assert.ok(ready, log);
    for (const path of siteBusinessPaths) {
      const localized = `/zh-cn${path}`;
      const response = await fetch(`${base}${localized}`);
      assert.equal(response.status, 200, localized);
      verifyPage(await response.text(), localized);
    }
    t.diagnostic('开发模式：21 个中文业务页面全部通过 HTTP/HTML 验证。');
    const { chromium } = await import('playwright');
    browser = await chromium.launch({ headless: true });
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
      await page.goto(`${base}/about/`);
      await page.locator('.language-switcher summary').click();
      await page.locator('.language-switcher a[lang="zh-CN"]').click();
      await page.waitForURL(`${base}/zh-cn/about/`);
      assert.match(await page.locator('main').innerText(), /[\u4e00-\u9fff]/);
      assert.equal(await page.locator('.site-header .brand').getAttribute('href'), '/zh-cn/');
      if (width < 1101) {
        await page.locator('[data-menu-toggle]').click();
        await page.locator('.mobile-nav a[href="/zh-cn/quality/"]').click();
      } else await page.locator('.desktop-nav a[href="/zh-cn/quality/"]').click();
      await page.waitForURL(`${base}/zh-cn/quality/`);
      await page.reload();
      assert.match(await page.locator('main').innerText(), /[\u4e00-\u9fff]/);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await page.locator('.language-switcher summary').click();
      await page.locator('.language-switcher a[lang="en-US"]').click();
      await page.waitForURL(`${base}/quality/`);
      assert.equal(await page.locator('html').getAttribute('lang'), 'en');
      assert.deepEqual(errors, []);
      await page.close();
    }
    await browser.close(); browser = undefined;
    dev.kill();
    await new Promise(resolve => dev.exitCode !== null ? resolve() : dev.once('close', resolve));
    const build = spawn(process.execPath, ['node_modules/astro/astro.js', 'build', '--outDir', output], { env });
    let buildLog = '';
    build.stdout.on('data', chunk => { buildLog += chunk; });
    build.stderr.on('data', chunk => { buildLog += chunk; });
    assert.equal(await new Promise((resolve, reject) => { build.on('close', resolve); build.on('error', reject); }), 0, buildLog);
    for (const path of siteBusinessPaths) verifyPage(await readFile(join(output, 'zh-cn', path, 'index.html'), 'utf8'), `/zh-cn${path}`);
    t.diagnostic('静态构建：21 个中文业务页面通过；GraphQL 为本地空内容模拟，不是生产后台验收。');
  } finally {
    if (browser) await browser.close();
    dev.kill();
    fixture.close();
    await rm(output, { recursive: true, force: true });
  }
});
