import assert from 'node:assert/strict';
import { test } from 'node:test';

import { localCalendarDate } from '../lib/groups/model.ts';

test('daily group dates follow the phone across UTC midnight', () => {
  const original = process.env.TZ;
  try {
    process.env.TZ = 'Asia/Kolkata';
    assert.equal(localCalendarDate(new Date('2026-11-29T20:00:00Z')), '2026-11-30');
    process.env.TZ = 'America/Los_Angeles';
    assert.equal(localCalendarDate(new Date('2026-11-29T02:00:00Z')), '2026-11-28');
    assert.equal(localCalendarDate(new Date('2026-01-01T12:00:00Z')), '2026-01-01');
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
});
