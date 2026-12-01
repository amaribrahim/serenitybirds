import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanEmail, eventBody} from '../assets/serenity/waitlist.mjs';

test('cleanEmail trims and lower-cases', () => {
  assert.equal(cleanEmail('  Amar@Example.COM '), 'amar@example.com');
});
test('cleanEmail rejects what is not an address', () => {
  for (const bad of ['', '   ', 'no-at.com', 'a b@c.com', 'a@b', 'a@b.', '@b.com', 'a'.repeat(243) + '@example.com']) {
    assert.equal(cleanEmail(bad), null, JSON.stringify(bad));
  }
  assert.equal(('a'.repeat(243) + '@example.com').length, 255);
});
test('cleanEmail accepts 254 characters', () => {
  const ok = 'a'.repeat(242) + '@example.com';
  assert.equal(ok.length, 254);
  assert.equal(cleanEmail(ok), ok);
});
test('eventBody for waitlist_join carries the email and where', () => {
  const body = eventBody({
    key: 'k', event: 'waitlist_join', session: 's1',
    attrib: {product: 'p', referrer: 'https://r.example/'},
    props: {email: 'a@b.com', where: 'hero'}, url: 'https://serenitybirds.com/'
  });
  assert.equal(body.api_key, 'k');
  assert.equal(body.event, 'web_waitlist_join');
  assert.equal(body.distinct_id, 'web-s1');
  assert.equal(body.properties.email, 'a@b.com');
  assert.equal(body.properties.where, 'hero');
  assert.equal(body.properties.product, 'p');
  assert.equal(body.properties.$current_url, 'https://serenitybirds.com/');
  assert.equal(body.properties.$referrer, 'https://r.example/');
  assert.equal(body.properties.$process_person_profile, false);
  assert.equal(body.properties.$lib, 'serenity-page');
});
