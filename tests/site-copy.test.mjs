import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {flatten} from '../assets/serenity/copy-core.mjs';

const dir = new URL('../assets/serenity/', import.meta.url);
const versions = JSON.parse(readFileSync(new URL('versions.json', dir)));
const copy = Object.fromEntries(Object.entries(versions).map(([id, file]) =>
  [id, {...flatten(JSON.parse(readFileSync(new URL(file, dir))))}]));
const html = readFileSync(new URL('../serenity.html', import.meta.url), 'utf8');

const shared = {
  'android': 'Android coming soon.',
  'waitlist-button': 'Join the waitlist',
  'waitlist-placeholder': 'Your email',
  'waitlist-submit': 'Join',
  'waitlist-done': "You're on the list. We'll email you when it's on the App Store.",
  'waitlist-error': "That didn't go through. Try again?",
  'footer-privacy': 'Privacy',
  'footer-credits': 'Credits',
  'made-by': 'Made with ♥ by [Alien Emoji](https://alienemoji.com)',
};

test('all three versions carry the shared android, waitlist and footer blocks', () => {
  assert.deepEqual(Object.keys(copy), ['a', 'b', 'c']);
  for (const doc of Object.values(copy)) for (const [k, v] of Object.entries(shared)) assert.equal(doc[k], v, k);
});
test('no version has android-email', () => {
  for (const doc of Object.values(copy)) assert.ok(!('android-email' in doc));
});
test('every privacy-app links to the absolute policy', () => {
  for (const doc of Object.values(copy)) {
    assert.equal(doc['privacy-app'], "The app's own policy is at [alienemoji.com/privacy](https://alienemoji.com/privacy.html).");
  }
});
test("A's tagline, subtext and button note are the new text", () => {
  assert.equal(copy.a.tagline, 'The benefits of birding in an app.');
  assert.equal(copy.a.subtext, 'Go birding at home in a living aviary made of sound. Immerse yourself in serene birdsong and peaceful nature sounds.\nLearn about the birds you hear in true-to-life soundscapes of real birding hotspots.');
  assert.equal(copy.a['button-note'], "Free beta through TestFlight, Apple's app for testing.");
});
test("B and C keep their texts from the base commit", () => {
  const old = 'Immerse yourself in the calm of nature from wherever you are. Enter a living aviary of sound and explore true-to-life, generative soundscapes recreated from ecological data. Learn about the birds you hear and the calls they make.';
  assert.equal(copy.b.tagline, 'The power of birding in an app.');
  assert.equal(copy.b.subtext, old);
  assert.equal(copy.b['button-note'], "Free beta through TestFlight, Apple's app for testing. It takes a minute.");
  assert.equal(copy.c.tagline, 'A living aviary, made of sound.');
  assert.equal(copy.c.subtext, "Listen to birds come and go in an immersive spatial audio that makes you feel like you're really in nature.\n\nEavesdrop on the birds and listen to them socialize in this delightful bird habitat simulator.");
  assert.equal(copy.c['button-note'], "Free beta through TestFlight, Apple's app for testing.");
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
