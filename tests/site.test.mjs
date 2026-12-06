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
  assert.match(html, /noindex/);
  assert.doesNotMatch(data, /"visitors"|"pageviews"|"name"/);
  assert.ok(JSON.parse(data).ct);
});

test("/me is an exact copy of the home page", () => {
  assert.equal(read('src/pages/me.astro'), read('src/pages/index.astro'));
});

test("test pages /hey and /more lead to bouncy.ai/ludomi", () => {
  const one = read('src/pages/hey.astro'), two = read('src/pages/more.astro');
  assert.match(one, /href="\/more"/);
  assert.match(one, /canonicalPath="\/hey"/);
  assert.match(two, /href=\{destination\}/);
  assert.match(two, /const destination = 'https:\/\/bouncy\.ai\/ludomi';/);
  assert.match(two, /canonicalPath="\/more"/);
  assert.doesNotMatch(one + two, /url_destinazione|youtube|\/go\//i);
});

test("test pages and their privacy page name no platform", () => {
  // The destination address on /more is the only external name allowed.
  const pages = ['src/pages/hey.astro', 'src/pages/more.astro', 'src/pages/privacy.astro'].map(read).join('\n').replace('https://bouncy.ai/ludomi', '');
  assert.match(read('src/pages/hey.astro'), /privacyHref="\/privacy"/);
  assert.match(read('src/pages/more.astro'), /privacyHref="\/privacy"/);
  assert.doesNotMatch(pages, /SocialIcons|instagram|tiktok|snapchat|bouncy|vercel|youtube|\/lu\b|\/go\//i);
});

test("no leftover tracking code", () => {
  assert.equal(site.tracking_attivo, undefined);
  assert.equal(site.url_tracker, undefined);
  assert.doesNotMatch(read('vercel.json'), /api\//);
});
