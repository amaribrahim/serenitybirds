import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {SITE_URL, isLiveHost} from '../assets/serenity/site.mjs';

const dir = new URL('../assets/serenity/', import.meta.url);
const html = readFileSync(new URL('../serenity.html', import.meta.url), 'utf8');

test('the site url is serenitybirds.com', () => {
  assert.equal(SITE_URL, 'https://serenitybirds.com/');
});
test('only serenitybirds.com hosts count as live', () => {
  assert.ok(isLiveHost('serenitybirds.com'));
  assert.ok(isLiveHost('www.serenitybirds.com'));
  for (const h of ['alienemoji.com', '127.0.0.1', 'localhost', 'serenitybirds.com.evil.io', 'evilserenitybirds.com'])
    assert.equal(isLiveHost(h), false, h);
});
test('canonical, og:url and og:image point at the new domain', () => {
  assert.match(html, /<link rel="canonical" href="https:\/\/serenitybirds\.com\/">/);
  assert.match(html, /<meta property="og:url" content="https:\/\/serenitybirds\.com\/">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/serenitybirds\.com\/assets\/serenity\/elkmont\.jpg">/);
});
test('site.mjs is preloaded', () => {
  assert.ok(html.includes('<link rel="modulepreload" href="assets/serenity/site.mjs">'));
});
test('no alienemoji.com/serenity left in the page or modules', () => {
  const files = [['serenity.html', html], ...readdirSync(dir).filter(f => f.endsWith('.mjs'))
    .map(f => [f, readFileSync(new URL(f, dir), 'utf8')])];
  for (const [name, text] of files) assert.ok(!text.includes('alienemoji.com/serenity'), name);
});
