import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isValidInviteCode, isValidName, localCalendarDate, normalizeInviteCode, rankScores } from '../lib/groups/model.ts';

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

test('the fewest Reels rank first and ties share a rank', () => {
  const score = (id, count) => ({ member_id: id, display_name: id, reel_count: count });
  const scores = [
    score('Pending', null), score('Tied first', 0), score('Third', 4), score('Also first', 0),
  ];
  assert.deepEqual(
    rankScores(scores).map(({ member_id, rank }) => [member_id, rank]),
    [['Tied first', 1], ['Also first', 1], ['Third', 3], ['Pending', null]],
  );
  assert.equal(scores[0].member_id, 'Pending');
});

test('invite codes accept shared uppercase text and reject invalid characters', () => {
  const shared = '  0123456789ABCDEF  ';
  assert.equal(normalizeInviteCode(shared), '0123456789abcdef');
  assert.equal(isValidInviteCode(shared), true);
  assert.equal(isValidInviteCode('0123456789ABCDEZ'), false);
  assert.equal(isValidInviteCode('0123456789ABCDE'), false);
});

test('name validation counts Unicode code points after trimming', () => {
  assert.equal(isValidName('  🚀🚀  ', 2), true);
  assert.equal(isValidName('🚀🚀🚀', 2), false);
  assert.equal(isValidName('   ', 32), false);
});
