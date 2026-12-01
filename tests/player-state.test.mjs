import test from 'node:test';
import assert from 'node:assert/strict';
import {playsAfterSwitch} from '../assets/serenity/player-state.mjs';

test('playing carries over to the next place', () => {
  assert.equal(playsAfterSwitch({paused: false, ended: false}), true);
});
test('paused stays paused', () => {
  assert.equal(playsAfterSwitch({paused: true, ended: false}), false);
});
test('ended stays paused', () => {
  assert.equal(playsAfterSwitch({paused: false, ended: true}), false);
  assert.equal(playsAfterSwitch({paused: true, ended: true}), false);
});
test('never started stays paused', () => {
  assert.equal(playsAfterSwitch({paused: true}), false);
});
