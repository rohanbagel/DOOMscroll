import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { doomMilestone, selectDoomComment } from '../lib/doomMilestones.ts';

const catalog = JSON.parse(readFileSync(new URL('../assets/doom-commentary.json', import.meta.url), 'utf8'));

test('the latest reached milestone handles skips and keeps advancing past 2,000', () => {
  for (const [count, milestone] of [[0, 0], [4, 1], [68, 50], [69, 69], [124, 100],
    [498, 475], [510, 500], [1027, 1000], [1999, 1950], [2099, 2000], [8352, 8300]]) {
    assert.equal(doomMilestone(count), milestone);
  }
});

test('each milestone has a distinct pool and the catalog covers every milestone', () => {
  assert.ok(catalog.length >= 300);
  assert.equal(new Set(catalog.map((line) => line.id)).size, catalog.length);
  assert.equal(new Set(catalog.map((line) => line.remark)).size, catalog.length);
  for (const milestone of new Set(Array.from({ length: 2101 }, (_, count) => doomMilestone(count)))) {
    assert.ok(catalog.filter((line) => line.milestone === milestone).length >= 6);
  }
});

test('overflow rotates through its own pool before returning to the oldest remark', () => {
  const recent = [];
  for (let count = 2100; count < 4500; count += 100) {
    const next = selectDoomComment(catalog, doomMilestone(count), recent, () => 0);
    assert.equal(next.milestone, 2100);
    assert.ok(!recent.includes(next.id));
    recent.push(next.id);
  }
  assert.equal(selectDoomComment(catalog, 4500, recent, () => 0).id, recent[0]);
  assert.equal(selectDoomComment([], 500, recent), undefined);
});
