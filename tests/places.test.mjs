import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';

const html = readFileSync(new URL('../serenity.html', import.meta.url), 'utf8');
const places = [...html.matchAll(/<button[^>]*data-place="[^"]+"[^>]*>/g)].map(m => m[0]);
const attr = (tag, name) => tag.match(new RegExp(` ${name}="([^"]+)"`))?.[1];

test('there are exactly three places', () => {
  assert.equal(places.length, 3);
});
test('every place has its video and poster on disk', () => {
  for (const tag of places) for (const name of ['data-video', 'data-poster']) {
    const path = attr(tag, name);
    assert.ok(path, `${name} is set`);
    assert.ok(existsSync(new URL('../' + path, import.meta.url)), path);
  }
});
test('the player waits to load and never loops', () => {
  const video = html.match(/<video[^>]*>/)[0];
  assert.match(video, /preload="none"/);
  assert.doesNotMatch(video, /\bloop\b/);
});

const placeButtonsHtml = [...html.matchAll(/<button[^>]*data-place="[^"]+"[^>]*>.*?<\/button>/g)].map(m => m[0]);
test('each place button has a name and a habitat span with data-copy', () => {
  assert.equal(placeButtonsHtml.length, 3);
  for (const b of placeButtonsHtml) {
    assert.match(b, /<span class="name" data-copy="place-[a-z-]+"><\/span>/);
    assert.match(b, /<span class="habitat" data-copy="habitat-[a-z-]+"><\/span>/);
  }
});
const habitats = {
  'habitat-elkmont': 'Eastern Temperate Forest',
  'habitat-wild-river': 'Riverbank & Forest',
  'habitat-cades-night': 'Open Valley & Forest Edge',
};
const names = {'place-elkmont': 'Elkmont', 'place-wild-river': 'Wild River', 'place-cades-night': 'Cades Cove at Night'};
for (const file of ['copy.json', 'copy-b.json', 'copy-c.json']) {
  test(`${file}: habitats and plain place names`, () => {
    const places = JSON.parse(readFileSync(new URL('../assets/serenity/' + file, import.meta.url), 'utf8')).Places;
    for (const [k, v] of Object.entries(habitats)) assert.equal(places[k], v);
    for (const [k, v] of Object.entries(names)) assert.equal(places[k], v);
    for (const [k, v] of Object.entries(places)) if (k.startsWith('place-')) assert.ok(!v.includes('·'), k);
  });
}
