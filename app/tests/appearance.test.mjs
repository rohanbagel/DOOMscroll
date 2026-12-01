import assert from 'node:assert/strict';
import test from 'node:test';

import { readAppearance, resolveAppearance } from '../lib/appearance.ts';

test('appearance follows the device until an override is selected', () => {
  assert.equal(resolveAppearance('system', 'dark'), 'dark');
  assert.equal(resolveAppearance('system', null), 'light');
  assert.equal(resolveAppearance('light', 'dark'), 'light');
  assert.equal(resolveAppearance('dark', 'light'), 'dark');
});

test('missing and unsupported stored preferences fall back to System', () => {
  assert.equal(readAppearance(null), 'system');
  assert.equal(readAppearance('unknown'), 'system');
  assert.equal(readAppearance('dark'), 'dark');
});
