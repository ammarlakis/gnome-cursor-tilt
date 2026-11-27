import assert from 'node:assert/strict';
import test from 'node:test';

import {filterVelocity, nextTilt} from '../src/motion.js';

const defaults = {
  followDirection: true,
  alignmentOffset: 0,
  maxTurn: 180,
  maxTilt: 16,
  sensitivity: 125,
  settlingTime: 95,
};

test('ignores tiny alternating movements', () => {
  let velocity = null;
  let angle = 0;

  for (let frame = 0; frame < 60; frame++) {
    velocity = filterVelocity(velocity, frame % 2 ? 11 : -11, 9, 1 / 120);
    angle = nextTilt(angle, ...velocity, 1 / 120, defaults);
  }

  assert.equal(angle, 0);
});

test('turns straight down and aligns the Bibata arrow with the offset', () => {
  const settings = {...defaults, alignmentOffset: -7.5};
  const down = nextTilt(0, 0, 500, 1, settings);
  const right = nextTilt(0, 500, 0, 1, settings);

  assert.ok(Math.abs(down + 157.5) < 0.01);
  assert.ok(Math.abs(right - 112.5) < 0.01);
  assert.ok(Math.abs(nextTilt(down, 0, 0, 1, settings)) < 0.01);
});

test('stays inside the configured angle while turning between sides', () => {
  const settings = {...defaults, maxTurn: 150};
  let angle = settings.maxTurn;

  for (let frame = 0; frame < 100; frame++) {
    angle = nextTilt(angle, 0, 500, 1 / 120, settings);
    assert.ok(Math.abs(angle) <= settings.maxTurn + 1e-8);
  }

  assert.ok(angle < -149);
});

test('side-to-side mode responds only to horizontal movement', () => {
  const settings = {...defaults, followDirection: false, alignmentOffset: -7.5};

  assert.equal(nextTilt(0, 0, 500, 1, settings), 0);
  const lean = nextTilt(0, 1000, 0, 1, settings);
  assert.ok(lean > 8 && lean < settings.maxTilt);
});
