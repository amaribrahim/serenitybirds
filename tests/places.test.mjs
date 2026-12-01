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
