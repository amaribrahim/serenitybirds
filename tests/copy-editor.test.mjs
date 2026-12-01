import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {nightToggle} from '../tools/copy-editor/theme.mjs';

const folder = new URL('../tools/copy-editor/', import.meta.url);

function setup({stored = null, systemDark = false, blocked = false} = {}) {
  const store = new Map(stored === null ? [] : [['k', stored]]);
  const button = {attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(_, f) { this.click = f; }};
  const root = {style: {}};
  const storage = {
    getItem: k => { if (blocked) throw new Error('blocked'); return store.get(k) ?? null; },
    setItem: (k, v) => { if (blocked) throw new Error('blocked'); store.set(k, v); }
  };
  nightToggle(button, {key: 'k', root, storage, systemDark});
  return {button, root, store, pressed: () => button.attrs['aria-pressed']};
}

test('night mode follows the system until it is chosen', () => {
  assert.equal(setup({systemDark: true}).root.style.colorScheme, 'dark');
  assert.equal(setup({systemDark: false}).root.style.colorScheme, 'light');
});
test('a saved choice wins over the system', () => {
  assert.equal(setup({stored: 'off', systemDark: true}).root.style.colorScheme, 'light');
  assert.equal(setup({stored: 'on'}).pressed(), 'true');
});
test('each click flips night mode and remembers it', () => {
  const t = setup();
  t.button.click();
  assert.deepEqual([t.root.style.colorScheme, t.pressed(), t.store.get('k')], ['dark', 'true', 'on']);
  t.button.click();
  assert.deepEqual([t.root.style.colorScheme, t.pressed(), t.store.get('k')], ['light', 'false', 'off']);
});
test('night mode still works when the browser blocks storage', () => {
  const t = setup({blocked: true});
  t.button.click();
  assert.equal(t.root.style.colorScheme, 'dark');
});
test('the editor can be lifted out: only config.json knows about this project', () => {
  for (const name of readdirSync(folder).filter(n => /\.(mjs|html|css|py)$/.test(n))) {
    const text = readFileSync(new URL(name, folder), 'utf8');
    assert.doesNotMatch(text, /serenity|alien ?emoji/i, name);
    assert.doesNotMatch(text, /\.\.\//, `${name} reaches outside its folder`);
  }
});
test('config.json names a page and a copy file that exist', () => {
  const config = JSON.parse(readFileSync(new URL('config.json', folder), 'utf8'));
  for (const path of [config.page, config.versions]) assert.ok(readFileSync(new URL(`..${path}`, import.meta.url)).length, path);
});
