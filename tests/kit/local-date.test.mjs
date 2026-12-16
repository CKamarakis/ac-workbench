import test from 'node:test';
import assert from 'node:assert/strict';
import { localDate } from '../../plugins/kit/scripts/local-date.mjs';
import { today } from '../../plugins/kit/scripts/knowledge.mjs';

test('localDate uses the local calendar day, not UTC', () => {
  // 00:30 local time on 15 Dec: in UTC+1 this is still 14 Dec in UTC.
  const d = new Date(2026, 11, 15, 0, 30);
  assert.equal(localDate(d), '2026-12-15');
});

test('localDate pads month and day', () => {
  assert.equal(localDate(new Date(2026, 0, 5, 12)), '2026-01-05');
});

test('knowledge today() is the local date', () => {
  assert.equal(today(), localDate(new Date()));
});
