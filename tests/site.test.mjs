import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import site from '../config/site.config.json' with { type: 'json' };

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');




test('browser card never filters or redirects visitors on its own', () => {
  const code = read('public/inapp.js');
  assert.doesNotMatch(code, /location\.(replace|assign)\(|location(\.href)?\s*=[^=]/);
  assert.doesNotMatch(code, /fetch\(|sendBeacon|XMLHttpRequest/);
});

test('browser card offers no way to stay in the in-app browser', () => {
  const code = read('public/inapp.js');
  assert.doesNotMatch(code, /Continue here|inapp-continue|Escape|sessionStorage|\.remove\(\);\s*blocked/);
});

test('inline scripts stay disabled in the build', () => {
  assert.match(read('astro.config.mjs'), /assetsInlineLimit:\s*0/);
});

test('chat button links straight to the destination, with no 18+ screen', () => {
  const page = read('src/pages/go/[slug].astro');
  assert.match(page, /href=\{site\.url_destinazione\}/);
  assert.doesNotMatch(page, /age-confirmation|Are you over 18/);
  assert.equal(site.url_destinazione, 'https://bouncy.ai/wisty');
});

test("stats page is noindex and its data is encrypted", async () => {
  const { readFileSync } = await import("node:fs");
  const html = readFileSync(new URL("../public/stats/index.html", import.meta.url), "utf8");
  const data = readFileSync(new URL("../public/stats/data.json", import.meta.url), "utf8");
  const key = JSON.parse(readFileSync(new URL("../public/stats/key.json", import.meta.url), "utf8"));
  assert.ok(key.ct && key.salt && JSON.parse(data).wk);
  assert.match(html, /noindex/);
  assert.doesNotMatch(data, /"visitors"|"pageviews"|"name"/);
  assert.ok(JSON.parse(data).ct);
});

test("/me is an exact copy of the home page", () => {
  assert.equal(read('src/pages/me.astro'), read('src/pages/index.astro'));
});

for (const [first, second, policy] of [['hey', 'more', 'privacy']]) {
  test(`test pages /${first} and /${second} lead to bouncy.ai/ludomi`, () => {
    const one = read(`src/pages/${first}.astro`), two = read(`src/pages/${second}.astro`);
    assert.match(one, new RegExp(`href="/${second}"`));
    assert.match(one, new RegExp(`canonicalPath="/${first}"`));
    assert.match(two, /href=\{destination\}/);
    assert.match(two, /const destination = 'https:\/\/bouncy\.ai\/ludomi';/);
    assert.match(two, new RegExp(`canonicalPath="/${second}"`));
    assert.match(one + two, new RegExp(`privacyHref="/${policy}"`));
    assert.match(read(`src/pages/${policy}.astro`), new RegExp(`canonicalPath="/${policy}" backHref="/${first}"`));
    assert.doesNotMatch(one + two, /url_destinazione|youtube|\/go\//i);
  });
}

test("test pages and their privacy page name no platform", () => {
  // The destination address on /more is the only external name allowed.
  const pages = ['src/pages/hey.astro', 'src/pages/more.astro', 'src/pages/privacy.astro', 'src/pages/now.astro', 'src/pages/view.astro', 'src/pages/info.astro', 'src/components/NeutralPrivacy.astro'].map(read).join('\n').replaceAll('https://bouncy.ai/ludomi', '').replaceAll('https://www.youtube.com/watch?v=dQw4w9WgXcQ', '');
  assert.doesNotMatch(pages, /SocialIcons|instagram|tiktok|snapchat|bouncy|vercel|youtube|\/lu\b|\/go\//i);
});

test("no leftover tracking code", () => {
  assert.equal(site.tracking_attivo, undefined);
  assert.equal(site.url_tracker, undefined);
  assert.doesNotMatch(read('vercel.json'), /api\//);
});

test("stylesheet keeps a fixed name", () => {
  assert.match(read('astro.config.mjs'), /_astro\/_slug_\.\[hash\]\[extname\]/);
});

test("stories link: /now only asks to open /view, /view leads to the test video", () => {
  const now = read('src/pages/now.astro'), view = read('src/pages/view.astro'), bridge = read('public/bridge.js');
  assert.match(now, /'\/view'/);
  assert.match(now, /data-target=\{next\}/);
  assert.match(now, /inApp=\{false\}/);
  assert.doesNotMatch(now, /bouncy|ProfileCard|destination/i);
  assert.match(view, /const destination = 'https:\/\/www\.youtube\.com\/watch\?v=dQw4w9WgXcQ';/);
  assert.match(view, /canonicalPath="\/view"/);
  assert.match(view, /privacyHref="\/info"/);
  assert.match(read('src/pages/info.astro'), /canonicalPath="\/info" backHref="\/view"/);
  assert.match(bridge, /location\.replace\(target\)/);
  assert.match(bridge, /intent:\/\//);
  assert.match(bridge, /instagram:\/\/extbrowser/);
});

test("stats config covers both sites and their flows", () => {
  const cfg = JSON.parse(read('tools/stats-config.json'));
  assert.deepEqual(cfg.sites.map((s) => s.projectId), ['prj_AU5Y7EJL412WRsvQnfUHQyMFDTIr', 'prj_y7RrZa8J3xBilBRwQAxYASgES94W']);
  for (const s of cfg.sites) for (const f of s.flows) assert.ok(f.first.length && 'second' in f);
  assert.match(read('tools/build-stats.mjs'), /make-stats\.mjs/);
});
