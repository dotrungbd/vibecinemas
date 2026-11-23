import assert from 'node:assert/strict';
import test from 'node:test';
import { addCalendarDays, formatHanoiDate, formatHanoiDateTime, getHanoiDateKey } from './dateTime.js';

test('uses the Hanoi calendar day rather than the UTC day', () => {
  assert.equal(getHanoiDateKey(new Date('2025-01-01T18:00:00.000Z')), '2025-01-02');
});

test('adds calendar days across month and year boundaries', () => {
  assert.equal(addCalendarDays('2025-12-31', 1), '2026-01-01');
});

test('formats schedule dates and timestamps in Hanoi time', () => {
  assert.equal(formatHanoiDate('2025-01-02', { day: '2-digit', month: '2-digit', year: 'numeric' }), '02/01/2025');
  assert.equal(
    formatHanoiDateTime('2025-01-01T18:00:00.000Z', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
    '01:00',
  );
});
