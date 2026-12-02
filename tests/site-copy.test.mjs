import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {flatten} from '../assets/serenity/copy-core.mjs';

const dir = new URL('../assets/serenity/', import.meta.url);
const versions = JSON.parse(readFileSync(new URL('versions.json', dir)));
const copy = Object.fromEntries(Object.entries(versions).map(([id, file]) =>
  [id, {...flatten(JSON.parse(readFileSync(new URL(file, dir))))}]));
const html = readFileSync(new URL('../serenity.html', import.meta.url), 'utf8');

// Copy is Amar's to edit in the editor, and publish.command runs these tests, so they check structure, never wording.
const blocks = ['android', 'waitlist-button', 'waitlist-placeholder', 'waitlist-submit', 'waitlist-done', 'waitlist-error',
  'waitlist-why', 'waitlist-platform-label', 'waitlist-iphone', 'waitlist-android', 'waitlist-fine',
  'footer-privacy', 'footer-credits', 'made-by', 'privacy', 'privacy-app', 'credits'];

test('all three versions carry the shared android, waitlist and footer blocks', () => {
  assert.deepEqual(Object.keys(copy), ['a', 'b', 'c']);
  for (const [id, doc] of Object.entries(copy)) for (const k of blocks) assert.ok(k in doc, `${id}: ${k}`);
});
test('every version has the same blocks', () => {
  const keys = doc => Object.keys(doc).sort().join();
  for (const doc of Object.values(copy)) assert.equal(keys(doc), keys(copy.a));
});
test('no version has android-email', () => {
  for (const doc of Object.values(copy)) assert.ok(!('android-email' in doc));
});
test('links in the footer copy are absolute (the page lives on its own domain)', () => {
  for (const doc of Object.values(copy)) for (const k of ['privacy-app', 'credits', 'made-by', 'waitlist-error']) {
    for (const [, url] of doc[k].matchAll(/\]\(([^)]+)\)/g)) assert.match(url, /^(https:|mailto:)/, `${k}: ${url}`);
  }
});
test('the page has no android section', () => {
  assert.ok(!html.includes('data-copy="android-email"'));
  assert.ok(!/class="[^"]*\bandroid\b[^"]*"/.test(html));
});
test('the waitlist markup uses its copy blocks and sits under the iPhone button', () => {
  for (const k of ['waitlist-button', 'waitlist-submit', 'waitlist-done', 'waitlist-error']) assert.ok(html.includes(`data-copy="${k}"`), k);
  assert.ok(html.includes('data-copy-placeholder="waitlist-placeholder"'));
  assert.ok(html.indexOf('id="cta"') < html.indexOf('class="wl-open"'));
});
test('the platform choice is two optional radios, and the new copy blocks are in the markup', () => {
  for (const k of ['waitlist-why', 'waitlist-platform-label', 'waitlist-iphone', 'waitlist-android', 'waitlist-fine']) assert.ok(html.includes(`data-copy="${k}"`), k);
  assert.match(html, /<input type="radio" name="platform" value="iphone"/);
  assert.match(html, /<input type="radio" name="platform" value="android"/);
  assert.ok(!/name="platform"[^>]*required/.test(html));
});
