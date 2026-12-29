import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { load } from './test-helpers.mjs';

const { summarizeFares } = await load("export * from './src/lib/guide-fares'", { supabase: 'export const supabase={};' });
const { AIRPORT_GUIDES } = await load("export * from './src/data/airport-guides'", {});
const { blogPosts } = await load("export * from './src/data/blog'", {});

const fare = (destination, price, sent_at = '2026-12-01T15:00:00Z', extra = {}) => ({ id: `${destination}-${price}`, destination, price, airline: 'Frontier', sent_at, raw_title: '', ...extra });

test('guide fares: one line per city, cheapest first, with the middle price', () => {
  const list = summarizeFares([fare('Denver, USA', 90), fare('Denver, USA', 60), fare('Denver, USA', 80), fare('Miami, USA', 40)]);
  assert.deepEqual(list.map((x) => [x.to, x.low, x.middle]), [['Miami', 40, null], ['Denver', 60, 80]]);
});

test('guide fares: leaves out parks, tests, bare codes and long-haul prices', () => {
  assert.deepEqual(summarizeFares([
    fare('Yosemite National Park, USA', 200), fare('CUN', 89), fare('Paris, France', 700), fare('Denver, USA', 50, undefined, { raw_title: '[TEST] x' }), fare('Denver, USA', 0),
  ]), []);
});

test('every guide in the sitemap has a page, and every guide is in the sitemap', () => {
  const inSitemap = [...readFileSync('src/pages/sitemap-index.xml.ts', 'utf8').matchAll(/'\/guides\/([a-z]{3})'/g)].map((m) => m[1].toUpperCase()).sort();
  assert.deepEqual(Object.keys(AIRPORT_GUIDES).sort(), inSitemap);
});

test('guides and posts stay free of the old jargon', () => {
  // Every page visitors can open, plus the emails sent from the signup and settings pages.
  const pages = readdirSync('src/pages', { recursive: true }).map((x) => String(x).replaceAll('\\', '/')).filter((x) => x.endsWith('.astro') && !x.startsWith('admin/')).map((x) => 'src/pages/' + x);
  const files = [...pages, 'src/components/ReadPage.astro', 'src/components/FareList.astro', 'src/pages/api/subscribe.ts', 'src/pages/api/request-access.ts', 'src/pages/api/unsubscribe.ts'];
  assert.ok(pages.length >= 14);
  const text = JSON.stringify([AIRPORT_GUIDES, blogPosts]) + files.map((x) => readFileSync(x, 'utf8')).join('\n');
  for (const bad of [/glitch/i, /algorithm/i, /arbitrage/i, /\bmoat\b/i, /\bintel(ligence)?\b/i, /unicorn/i, /AI Scout/i, /sweet spot/i, /leverag/i, /savvy/i, /founding member/i, /early access/i, /GlobalNav/, /—/]) assert.doesNotMatch(text, bad);
});

test('links inside guides and posts point to pages that exist', () => {
  const slugs = new Set(blogPosts.map((post) => post.slug));
  const links = [...JSON.stringify([AIRPORT_GUIDES, blogPosts]).matchAll(/(?:href=\\"|"href":")(\/[^"\\#]*)/g)].map((m) => m[1]);
  assert.ok(links.length > 30);
  for (const link of links) {
    const [, area, page] = link.split('/');
    if (area === 'blog') assert.ok(slugs.has(page), link);
    else if (area === 'guides' && page && page !== 'rio-grande-valley') assert.ok(AIRPORT_GUIDES[page.toUpperCase()], link);
    else assert.match(link, /^\/(guides|past-deals|guides\/rio-grande-valley|deals\/from\/[a-z]{3})$/);
  }
});

test('the settings page never loads analytics, because its address holds a private code', () => {
  assert.match(readFileSync('src/pages/manage-subscription.astro', 'utf8'), /analytics=\{false\}/);
  assert.match(readFileSync('src/components/ReadPage.astro', 'utf8'), /\{analytics && <Analytics \/>\}/);
});
