import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {frameFrom} from '../assets/serenity/frame.mjs';

test('only the exact value iphone turns the frame on', () => {
  assert.equal(frameFrom('?frame=iphone'), 'iphone');
  assert.equal(frameFrom('?v=b&frame=iphone'), 'iphone');
  for (const s of ['', '?frame=', '?frame=IPhone', '?frame=android', '?frame=iphone2', '?frame=1', '?layout=narrow']) assert.equal(frameFrom(s), '', s);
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
