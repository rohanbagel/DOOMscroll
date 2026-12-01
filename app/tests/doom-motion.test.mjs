import assert from 'node:assert/strict';
import test from 'node:test';

import { doomStride } from '../lib/doomGait.ts';
import { doomArc, doomFrame, fullDoomBounds } from '../lib/doomMotionGeometry.ts';

test('rest crop and full frame share the same center across viewport sizes', () => {
  for (const size of [64, 100, 156, 212]) {
    const frame = doomFrame(size);
    const bounds = fullDoomBounds(40, 80, size);
    assert.equal(bounds.x + frame.insetX, 40);
    assert.equal(bounds.y + frame.insetY, 80);
    assert.equal(bounds.width, frame.width);
  }
});

test('journey lifts into an arc and lands at the exact measured destination', () => {
  const origin = { x: 180, y: 140, width: 116 };
  const destination = { x: 32, y: 300, width: 166 };
  assert.deepEqual(doomArc(origin, destination, 0), origin);
  assert.deepEqual(doomArc(origin, destination, 1), destination);
  const midpoint = doomArc(origin, destination, 0.5);
  assert.equal(midpoint.x, 106);
  assert.equal(midpoint.width, 141);
  assert.ok(midpoint.y < 220);
});

test('walking legs alternate and all gait channels loop continuously', () => {
  assert.equal(doomStride(0, 0), doomStride(0.5, 1));
  assert.equal(doomStride(0, 1), doomStride(0.5, 0));
  for (let channel = 0; channel < 5; channel++) {
    assert.equal(doomStride(0, channel), doomStride(1, channel));
    assert.ok(Math.abs(doomStride(0.9999, channel) - doomStride(0, channel)) < 0.01);
  }
});
