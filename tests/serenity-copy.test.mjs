import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {flatten, pickVersion, unusedBlocks, toHTML, toPlain} from '../assets/serenity/copy-core.mjs';
import {parseDoc, formatDoc} from '../tools/copy-editor/doc.mjs';

const files = JSON.parse(readFileSync(new URL('../assets/serenity/versions.json', import.meta.url)));
const pick = query => pickVersion(Object.keys(files), new URLSearchParams(query), {s: 'c'});

test('sections flatten into one lookup of blocks', () => {
  assert.deepEqual({...flatten({Hero: {tagline: 'Hi'}, Footer: {made: 'By us'}})}, {tagline: 'Hi', made: 'By us'});
});
test('direct and campaign links select the right document, including old S links', () => {
  for (const [query, id] of Object.entries({'': 'a', 'v=B': 'b', 'v=c': 'c', 'v=s': 'c',
    'utm_content=s-flyer': 'c', 'v=b&utm_content=c-flyer': 'b', 'v=constructor': 'a'})) {
    assert.equal(pick(query), id);
  }
});
test('each version maps to a distinct file and round-trips through the editor', () => {
  assert.deepEqual(Object.keys(files), ['a', 'b', 'c']);
  assert.equal(new Set(Object.values(files)).size, 3);
  for (const file of Object.values(files)) {
    const json = JSON.parse(readFileSync(new URL('../assets/serenity/' + file, import.meta.url)));
    assert.deepEqual(parseDoc(formatDoc(json)), {json, errors: []});
  }
});
test('unused blocks are reported', () => {
  assert.deepEqual(unusedBlocks({tagline: 'used', tagine: 'typo'}, new Set(['tagline'])), ['tagine']);
});
test('copy is text: angle brackets and ampersands never become markup', () => {
  assert.equal(toHTML('<b>R&B</b> "hi"'), '&lt;b&gt;R&amp;B&lt;/b&gt; &quot;hi&quot;');
});
test('line breaks and *emphasis* render', () => {
  assert.equal(toHTML('Birdsong,\n*all around you.*'), 'Birdsong,<br><em>all around you.</em>');
});
test('links render, including addresses with brackets in them', () => {
  assert.equal(toHTML('[Tim](https://x.org/A_(6854).jpg), ok'), '<a href="https://x.org/A_(6854).jpg">Tim</a>, ok');
  assert.equal(toHTML('[us](mailto:a@b.com?subject=x&body=y)'), '<a href="mailto:a@b.com?subject=x&amp;body=y">us</a>');
  assert.equal(toHTML('[policy](privacy.html)'), '<a href="privacy.html">policy</a>');
});
test('script links are left as plain text', () => {
  assert.equal(toHTML('[x](javascript:alert)'), '[x](javascript:alert)');
});
test('asterisks inside a link address are left alone', () => {
  assert.equal(toHTML('[a](https://x.org/*b*) *c*'), '<a href="https://x.org/*b*">a</a> <em>c</em>');
});
test('plain text drops markup and line breaks', () => {
  assert.equal(toPlain('Birdsong,\n*all* [around](https://x.org) you'), 'Birdsong, all around you');
});

test('a tag document becomes sectioned JSON', () => {
  const {json, errors} = parseDoc('# Hero\n\n<tagline>\nLine one\n*line two*\n</tagline>\n<subtext> Inline </subtext>\n\n# QR\n<qr>\nScan "this", ok?\n</qr>');
  assert.deepEqual(errors, []);
  assert.deepEqual(json, {Hero: {tagline: 'Line one\n*line two*', subtext: 'Inline'}, QR: {qr: 'Scan "this", ok?'}});
});
test('blank lines inside a block survive and # inside a block is text', () => {
  assert.deepEqual(parseDoc('# S\n<a>\none\n\n# two\n</a>').json, {S: {a: 'one\n\n# two'}});
});
test('an empty block is kept as empty text', () => {
  assert.deepEqual(parseDoc('# S\n<a></a>\n<b>\n</b>').json, {S: {a: '', b: ''}});
});
test('blocks before any heading still save', () => {
  assert.deepEqual(parseDoc('<a>x</a>').json, {Copy: {a: 'x'}});
});
test('mistakes are reported with their line', () => {
  const errs = t => parseDoc(t).errors;
  assert.deepEqual(errs('<a>\nx\n<b>y</b>'), ['Line 1: <a> is never closed']);
  assert.deepEqual(errs('<a>\nx\n</b>'), ['Line 1: <a> is never closed']);
  assert.deepEqual(errs('<a>\nx'), ['Line 1: <a> is never closed']);
  assert.deepEqual(errs('# S\nstray'), ['Line 2: text outside a block']);
  assert.deepEqual(errs('<a>x</a>\n# T\n<a>y</a>'), ['Line 3: <a> is used twice']);
});
test('an unclosed block does not swallow the blocks after it', () => {
  const {json, errors} = parseDoc('<a>\nx\n<b>\ny\n</b>');
  assert.deepEqual(errors, ['Line 1: <a> is never closed']);
  assert.deepEqual(json, {Copy: {a: 'x', b: 'y'}});
});
test('the shipped copy survives a round trip through the editor', () => {
  const json = JSON.parse(readFileSync(new URL('../assets/serenity/copy.json', import.meta.url), 'utf8'));
  const back = parseDoc(formatDoc(json));
  assert.deepEqual(back.errors, []);
  assert.deepEqual(back.json, json);
  assert.equal(JSON.stringify(back.json), JSON.stringify(json), 'order is kept');
});
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const asked = new Set([...read('../serenity.html').matchAll(/data-copy(?:-placeholder)?="([^"]+)"/g)].map(m => m[1]));
test('every block the page asks for exists in the shipped copy', () => {
  const copy = flatten(JSON.parse(read('../assets/serenity/copy.json')));
  assert.ok(asked.size > 5, 'page is wired to the copy');
  for (const key of asked) assert.ok(key in copy, `${key} is in copy.json`);
});
test('no version holds text the page never shows', () => {
  for (const file of Object.values(files)) {
    const copy = flatten(JSON.parse(read('../assets/serenity/' + file)));
    assert.deepEqual(unusedBlocks(copy, asked), [], file);
  }
});
