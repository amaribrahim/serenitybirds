import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {frameFrom} from '../assets/serenity/frame.mjs';

test('the iphone frame is the default; only the exact value none turns it off', () => {
  assert.equal(frameFrom('?frame=none'), '');
  assert.equal(frameFrom('?v=b&frame=none'), '');
  for (const s of ['', '?frame=', '?frame=iphone', '?frame=None', '?frame=android', '?frame=1', '?layout=narrow']) assert.equal(frameFrom(s), 'iphone', s);
});
test('the frame block does not clip or move the overlay', () => {
  const css = readFileSync(new URL('../assets/serenity/serenity.css', import.meta.url), 'utf8');
  const tail = css.slice(css.indexOf('/* ---- ?frame'));
  assert.doesNotMatch(tail, /\.overlay/);
});
test('serenity.mjs sets dataset.frame only from frameFrom, and the css frame rules are all under data-frame', () => {
  const js = readFileSync(new URL('../assets/serenity/serenity.mjs', import.meta.url), 'utf8');
  assert.match(js, /if \(frameFrom\(location\.search\)\) document\.documentElement\.dataset\.frame = frameFrom\(location\.search\)/);
  assert.equal((js.match(/dataset\.frame/g) || []).length, 1);
  const css = readFileSync(new URL('../assets/serenity/serenity.css', import.meta.url), 'utf8');
  const tail = css.slice(css.indexOf('/* ---- ?frame=iphone')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{/g, '');
  const rules = tail.split('}').map(r => r.split('{')[0].trim()).filter(Boolean);
  for (const sel of rules) assert.ok(sel.startsWith(':root[data-frame="iphone"]') || sel === '.island', sel);
});
