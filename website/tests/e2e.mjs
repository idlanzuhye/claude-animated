/**
 * End-to-end checks against real builds. Run: npm test
 * Needs Playwright with Chromium (npm i -g playwright && npx playwright install chromium).
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('..', import.meta.url).pathname;
const tmp = join(root, 'node_modules/.cache/e2e');
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || !detail ? '' : `\n       ${detail}`}`); };

const build = (dir, env = {}) => new Promise((resolve, reject) => {
  const p = spawn('npx', ['astro', 'build', '--outDir', dir], { cwd: root, env: { ...process.env, ...env } });
  let log = ''; p.stdout.on('data', (d) => (log += d)); p.stderr.on('data', (d) => (log += d));
  p.on('close', (c) => (c ? reject(new Error(log)) : resolve(log)));
});
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.avif': 'image/avif', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webm': 'video/webm', '.mp4': 'video/mp4', '.xml': 'application/xml', '.txt': 'text/plain' };
let feed = null;
const serve = (dir) => new Promise((resolve) => {
  const s = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/feed.json') { res.writeHead(feed ? 200 : 500, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(feed)); }
    let f = join(dir, path); if (path.endsWith('/')) f = join(f, 'index.html');
    if (!existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    const body = readFileSync(f); const r = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? ''); const h = { 'Content-Type': types[extname(f)] ?? 'application/octet-stream', 'Accept-Ranges': 'bytes' };
    if (r) { const a = +r[1], b = r[2] ? +r[2] : body.length - 1; res.writeHead(206, { ...h, 'Content-Range': `bytes ${a}-${b}/${body.length}` }); return res.end(body.subarray(a, b + 1)); }
    res.writeHead(200, h); res.end(body);
  }).listen(0, () => resolve({ url: `http://localhost:${s.address().port}`, close: () => s.close() }));
});

// ---- builds: one at a time, since they share Astro's cache folder
const soon = new Date(Date.now() + 86400_000 * 3).toISOString();
const variants = { base: {}, limited: { PUBLIC_BOOKING_STATUS: 'limited', PUBLIC_PROMO_ENDS_AT: soon, PUBLIC_BOOKING_FEED_URL: '/feed.json', SITE_URL: 'https://domain.test' }, full: { PUBLIC_BOOKING_STATUS: 'full', PUBLIC_PROMO_ENDS_AT: '2020-01-01T00:00:00+08:00' } };
const site = {};
for (const [k, env] of Object.entries(variants)) { await build(join(tmp, k), env); site[k] = await serve(join(tmp, k)); }
let rejected = false; try { await build(join(tmp, 'bad'), { PUBLIC_BOOKING_STATUS: 'maybe' }); } catch { rejected = true; }
check('an invalid booking status stops the build', rejected);

const browser = await chromium.launch();
const open = async (url, options = {}, init) => {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, ...options });
  const page = await ctx.newPage(); page.problems = [];
  page.on('pageerror', (e) => page.problems.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/feed.json')) page.problems.push(`${r.status()} ${r.url()}`); });
  if (init) await init(page);
  await page.goto(url, { waitUntil: 'load' });
  return page;
};
const wa = 'https://wa.me/601151708303';
const pack = (n) => `${wa}?text=Hi%20EYzii%2C%20I%27m%20interested%20in%20the%20${n}%20package.`;

const motionChecks = async () => {
  const asked = []; const r = await open(site.base.url, { reducedMotion: 'reduce' }, (x) => { x.on('request', (q) => asked.push(q.url())); });
  await r.waitForTimeout(1500);
  check('reduced motion: no video, no GSAP, everything visible', !asked.some((u) => /\/video\/|motion\./.test(u)) && (await r.evaluate(() => [...document.querySelectorAll('[data-reveal],.line > span,[data-screen] > *')].every((e) => { const c = getComputedStyle(e); return c.opacity === '1' && c.visibility === 'visible' && c.transform === 'none'; }))));
  const n = await open(site.base.url, { javaScriptEnabled: false });
  check('works without JavaScript', await n.locator('.frame-text').first().isVisible() && (await n.locator('header [data-lang="ms"]').getAttribute('href')) === '/ms/');
};

const suites = {
  async content() {
    const p = await open(site.base.url);
    const hrefs = await p.$$eval('a[href*="wa.me"]', (a) => a.map((x) => ({ href: x.getAttribute('href'), pack: x.dataset.trackPackage, target: x.target })));
    for (const n of ['Starter', 'Master', 'Elite']) check(`${n} button opens the exact WhatsApp link`, hrefs.filter((h) => h.pack === n.toLowerCase() && h.href === pack(n)).length === 1);
    check('every other WhatsApp button uses the general link in a new tab', hrefs.filter((h) => !h.pack).every((h) => h.href === wa) && hrefs.every((h) => h.target === '_blank'));
    const prices = await p.$$eval('[data-price]', (e) => e.map((x) => x.textContent));
    check('prices are RM199, RM899, RM1,999', prices.join() === 'RM199,RM899,RM1,999', prices.join());
    const dead = await p.$$eval('a', (a) => a.filter((x) => { const h = x.getAttribute('href'); return !h || h === '#' || (h.startsWith('#') && !document.getElementById(h.slice(1))); }).map((x) => x.outerHTML));
    check('no dead links', dead.length === 0, dead.join());
    check('no countdown without a promotion', (await p.$('[data-countdown]')) === null);
    check('no booking notification without a feed', (await p.$('[data-toast-region]')) === null);
    const a11y = await p.evaluate(() => ({
      h1: document.querySelectorAll('h1').length, noAlt: [...document.images].filter((i) => !i.alt).length,
      noName: [...document.querySelectorAll('a,button')].filter((b) => !(b.getAttribute('aria-label') || b.textContent.trim())).length,
      ids: [...document.querySelectorAll('[id]')].map((e) => e.id).filter((x, i, a) => a.indexOf(x) !== i).length,
      levels: [...document.querySelectorAll('h1,h2,h3,h4')].map((h) => +h.tagName[1]).every((l, i, a) => i === 0 || l - a[i - 1] <= 1),
    }));
    check('one h1, ordered headings, alt text, named controls, unique ids', a11y.h1 === 1 && !a11y.noAlt && !a11y.noName && !a11y.ids && a11y.levels, JSON.stringify(a11y));
    check('no page errors or missing files', p.problems.length === 0, p.problems.join('; '));
  },
  async navigation() {
    const p = await open(site.base.url);
    for (const id of await p.$$eval('[data-nav]', (a) => a.map((x) => x.dataset.nav))) {
      await p.click(`[data-nav="${id}"]`);
      const ok = await p.waitForFunction((i) => { const r = document.getElementById(i).getBoundingClientRect(); return Math.abs(r.top - 72) < 6 || (r.top >= 0 && innerHeight + scrollY >= document.body.scrollHeight - 2); }, id, { timeout: 6000 }).then(() => true, () => false);
      check(`nav link scrolls to #${id}`, ok);
    }
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await p.click('#home a[href="#packages"]');
    check('hero button scrolls to packages', await p.waitForFunction(() => Math.abs(document.getElementById('packages').getBoundingClientRect().top - 72) < 6, null, { timeout: 6000 }).then(() => true, () => false));

    const m = await open(site.base.url, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await m.tap('[data-menu-button]');
    check('mobile menu opens and blocks the page behind', await m.evaluate(() => !document.querySelector('[data-menu]').hidden && document.querySelector('main').inert));
    await m.keyboard.press('Escape');
    check('Escape closes the menu', await m.evaluate(() => document.querySelector('[data-menu]').hidden && !document.querySelector('main').inert));
    await m.tap('[data-menu-button]'); await m.tap('[data-menu-link][href="#faq"]');
    check('menu link closes the menu and scrolls', await m.waitForFunction(() => document.querySelector('[data-menu]').hidden && Math.abs(document.getElementById('faq').getBoundingClientRect().top - 72) < 8, null, { timeout: 6000 }).then(() => true, () => false));
  },
  async language() {
    const p = await open(site.base.url);
    const ms = await open(`${site.base.url}/ms/`);
    const grab = (x) => x.evaluate(() => [...document.querySelectorAll('[data-i18n],[data-i18n-alt],[data-i18n-aria]')].map((e) => [e.dataset.i18n ?? '', e.dataset.i18n ? e.textContent : '', e.alt ?? '', e.getAttribute('aria-label') ?? ''].join('|')));
    await p.evaluate(() => { window.stillHere = true; }); const before = await grab(p);
    await p.click('header [data-lang="ms"]');
    const after = await grab(p), server = await grab(ms);
    check('switching happens without a reload', await p.evaluate(() => window.stillHere === true && document.documentElement.lang === 'ms' && location.pathname === '/ms/'));
    const diff = after.filter((x, i) => x !== server[i]);
    check(`all ${after.length} switched texts match the Malay page`, diff.length === 0, diff.slice(0, 3).join(' ## '));
    const same = [...new Set(after.filter((x, i) => x === before[i]))];
    check('nothing is left in English (apart from shared words)', same.every((x) => /^(nav\.portfolio|contact\.whatsapp)\|/.test(x)), same.join(' ## '));
    check('Malay title is set', (await p.title()).includes('Penerbitan Video'));
    await p.click('header [data-lang="en"]');
    check('switching back restores English', JSON.stringify(await grab(p)) === JSON.stringify(before) && (await p.evaluate(() => location.pathname)) === '/');
  },
  async layout() {
    await Promise.all([[360, 740], [390, 844], [412, 915], [768, 1024], [1024, 768], [1280, 800], [1366, 768], [1920, 1080]].flatMap(([w, h]) => ['/', '/ms/'].map(async (path) => {
      const p = await open(site.base.url + path, { viewport: { width: w, height: h }, isMobile: w < 1000, hasTouch: w < 1000 });
      await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 25)); } });
      const r = await p.evaluate(() => {
        const vw = document.documentElement.clientWidth; const s = document.querySelector('[data-screen]').getBoundingClientRect();
        return {
          wide: document.documentElement.scrollWidth > vw,
          cut: [...document.querySelectorAll('h1,h2,h3,p,a,dd,dt')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && !e.closest('[aria-hidden],[hidden],.sr-only') && !e.classList.contains('sr-only') && (b.right > vw + 1 || b.left < -1 || e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline'); }).map((e) => e.textContent.trim().slice(0, 40)),
          screen: [...document.querySelectorAll('[data-screen] > *')].every((e) => { const b = e.getBoundingClientRect(); return b.left >= s.left - 1 && b.right <= s.right + 1 && b.top >= s.top - 1 && b.bottom <= s.bottom + 1; }),
          small: [...document.querySelectorAll('a.btn,button:not([data-frame-button])')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.height < 44; }).length,
        };
      });
      check(`${w}px ${path} no overflow, no cut text, 44px buttons`, !r.wide && !r.cut.length && r.screen && !r.small, JSON.stringify(r));
      await p.context().close();
    })));
  },
  async hero() {
    const p = await open(site.base.url);
    if (!(await p.$('[data-hero-video]'))) {
      check('no video configured: the still image fills the hero, with no pause button', await p.evaluate(() => { const i = document.querySelector('#home img'); return i.complete && i.naturalWidth > 0 && i.getBoundingClientRect().height >= innerHeight && !document.querySelector('[data-hero-toggle]'); }));
      const m = await open(site.base.url, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      check('phones get the portrait image', await m.evaluate(() => /hero-mobile/.test(document.querySelector('#home img').currentSrc)));
      return motionChecks();
    }
    check('hero video plays, muted and looping', await p.waitForFunction(() => { const v = document.querySelector('[data-hero-video]'); return v.currentTime > 0.2 && v.muted && v.loop && v.classList.contains('is-playing'); }, null, { timeout: 15000 }).then(() => true, () => false));
    await p.click('[data-hero-toggle]');
    check('pause button works', await p.evaluate(() => document.querySelector('[data-hero-video]').paused));
    await p.click('[data-hero-toggle]');
    check('play button works', await p.evaluate(() => !document.querySelector('[data-hero-video]').paused));
    const m = await open(site.base.url, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    check('phones get the portrait video and portrait image', await m.waitForFunction(() => /hero-mobile/.test(document.querySelector('[data-hero-video]').currentSrc) && /hero-mobile/.test(document.querySelector('#home img').currentSrc), null, { timeout: 15000 }).then(() => true, () => false));
    const f = await open(site.base.url, {}, (x) => x.route('**/video/**', (r) => r.abort()));
    await f.waitForTimeout(1500);
    check('if the video fails, the still image stays', await f.evaluate(() => { const i = document.querySelector('#home img'); return i.complete && i.naturalWidth > 0 && getComputedStyle(document.querySelector('[data-hero-video]')).opacity === '0' && document.querySelector('[data-hero-toggle]').hidden; }));
    await motionChecks();
  },
  async booking() {
    const text = (p, s) => p.locator(s).first().textContent();
    const b = await open(site.base.url), l = await open(site.limited.url), f = await open(site.full.url);
    check('status: open', (await text(b, '[data-i18n="booking.open"]')) === 'BOOKING OPEN');
    check('status: limited', (await text(l, '[data-i18n="booking.limited"]')) === 'LIMITED AVAILABILITY');
    check('status: full, with a matching button', (await text(f, '[data-i18n="booking.full"]')) === 'FULLY BOOKED' && (await text(f, '#booking a')).includes('next opening'));
    check('expired promotion: countdown is gone', await f.waitForFunction(() => !document.querySelector('[data-countdown]'), null, { timeout: 3000 }).then(() => true, () => false));
    check('active promotion: countdown is shown', (await l.locator('[data-countdown]').isVisible()) && (await text(l, '[data-unit="days"]')) === '02');

    const t = await open(site.limited.url, {}, (p) => p.clock.install({ time: new Date(Date.parse(soon) - 5000) }));
    await t.clock.runFor(2000); const running = await t.locator('[data-countdown]').isVisible();
    await t.clock.runFor(5000); const gone = (await t.locator('[data-countdown]').count()) === 0;
    await t.reload(); await t.clock.runFor(1500);
    check('countdown stops at expiry and does not restart on reload', running && gone && (await t.locator('[data-countdown]').count()) === 0);

    const now = Date.now(); const at = (h) => new Date(now - h * 3600_000).toISOString();
    const toast = async (events) => { feed = events && { events }; const p = await open(site.limited.url); await p.waitForTimeout(5600); return { p, on: await p.locator('[data-toast]').isVisible() }; };
    const real = await toast([{ id: 'a', type: 'confirmed', at: at(2) }, { id: 'old', type: 'enquiry', at: at(200) }]);
    check('a real booking event is announced with its true age', real.on && (await text(real.p, '[data-toast]')).includes('confirmed') && (await text(real.p, '[data-toast-time]')).includes('2 hours ago'));
    await real.p.click('[data-toast-close]'); await real.p.reload(); await real.p.waitForTimeout(5600);
    check('the same event is never shown twice', !(await real.p.locator('[data-toast]').isVisible()));
    check('old, future or invalid events are ignored', !(await toast([{ id: 'x', type: 'enquiry', at: at(200) }, { id: 'y', type: 'enquiry', at: at(-5) }, { id: 'z', type: 'fake', at: at(1) }])).on);
    check('a broken feed stays silent', !(await toast(null)).on);
  },
  async seo() {
    const p = await open(site.limited.url); const ms = await open(`${site.limited.url}/ms/`); const b = await open(site.base.url);
    const meta = (x, s, a = 'content') => x.locator(s).first().getAttribute(a);
    check('title and description', (await p.title()) === 'EYzii Film Production | Professional Video Production Malaysia' && (await meta(p, 'meta[name=description]')) === 'Professional video production and creative content services for businesses in Klang Valley and across Peninsular Malaysia.');
    check('canonical, hreflang and Open Graph use the configured domain', (await meta(p, 'link[rel=canonical]', 'href')) === 'https://domain.test/' && (await meta(ms, 'link[rel=canonical]', 'href')) === 'https://domain.test/ms/' && (await meta(p, 'meta[property="og:image"]')) === 'https://domain.test/og.jpg');
    check('no canonical is invented when there is no domain', (await b.locator('link[rel=canonical]').count()) === 0);
    const sm = await (await fetch(`${site.limited.url}/sitemap.xml`)).text(), rb = await (await fetch(`${site.limited.url}/robots.txt`)).text();
    check('sitemap and robots', sm.includes('<loc>https://domain.test/ms/</loc>') && rb.includes('Sitemap: https://domain.test/sitemap.xml'));
    check('structured data is valid JSON', JSON.parse(await p.locator('script[type="application/ld+json"]').textContent()).name === 'EYzii Film Production');
    const ev = await p.evaluate(() => { const out = []; addEventListener('eyzii:track', (e) => out.push(e.detail.event + ':' + (e.detail.package ?? e.detail.language))); document.addEventListener('click', (e) => e.target.closest('a[target]') && e.preventDefault()); document.querySelector('[data-track-package=elite]').click(); document.querySelector('#booking a').click(); document.querySelector('header [data-lang=ms]').click(); return out; });
    check('analytics events fire', ['package_click:elite', 'whatsapp_click:elite', 'booking_enquiry:en', 'language_select:ms'].every((e) => ev.includes(e)), ev.join());
  },
};
// The booking suite owns the shared feed; the rest are independent.
await Promise.all(Object.entries(suites).map(([name, run]) => run().catch((e) => check(`${name} suite completed`, false, e.message))));
await browser.close(); Object.values(site).forEach((s) => s.close());
console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
