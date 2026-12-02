import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanEmail, eventBody, subscribe, KIT_URL, platformFromUA} from '../assets/serenity/waitlist.mjs';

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

const fakeFetch = (res, calls = []) => async (url, init) => { calls.push({url, init}); if (res instanceof Error) throw res; return res; };
const reply = (status, json) => ({ok: status >= 200 && status < 300, status, json: async () => { if (json === undefined) throw new SyntaxError('empty'); return json; }});

test('subscribe posts the form to Kit', async () => {
  const calls = [];
  await subscribe({email: 'a@b.com', platform: 'android', fetch: fakeFetch(reply(200, {status: 'success'}), calls)});
  assert.equal(calls[0].url, 'https://app.kit.com/forms/10271372/subscriptions');
  assert.equal(KIT_URL, calls[0].url);
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.headers.Accept, 'application/json');
  assert.equal(calls[0].init.body.get('email_address'), 'a@b.com');
  assert.equal(calls[0].init.body.get('fields[platform]'), 'android');
});
test('subscribe leaves the platform out when none was chosen', async () => {
  for (const platform of [undefined, null, '']) {
    const calls = [];
    await subscribe({email: 'a@b.com', platform, fetch: fakeFetch(reply(200, {status: 'success'}), calls)});
    assert.ok(!calls[0].init.body.has('fields[platform]'));
  }
});
test('subscribe resolves true or false by Kit\'s reply', async () => {
  const go = res => subscribe({email: 'a@b.com', fetch: fakeFetch(res)});
  assert.equal(await go(reply(200, {status: 'success'})), true);
  assert.equal(await go(reply(200, {status: 'failed'})), false);
  assert.equal(await go(reply(500, {status: 'success'})), false);
  assert.equal(await go(reply(500)), false);
  assert.equal(await go(new Error('offline')), false);
  assert.equal(await go(reply(200)), true);
});
test('platformFromUA guesses the phone', () => {
  assert.equal(platformFromUA('Mozilla/5.0 (Linux; Android 14; Pixel 8)'), 'android');
  assert.equal(platformFromUA('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), 'iphone');
  assert.equal(platformFromUA('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)'), 'iphone');
  assert.equal(platformFromUA('Mozilla/5.0 (iPod touch; CPU iPhone OS 15_0)'), 'iphone');
  assert.equal(platformFromUA('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'), null);
  assert.equal(platformFromUA(undefined), null);
});
