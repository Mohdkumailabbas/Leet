import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateNextInterval } from '../services/revision.service.js';

const defaults = [1, 3, 7, 20, 45];

test('easy recall advances through configured intervals', () => {
  assert.deepEqual(calculateNextInterval('easy', 1, 0, defaults), { intervalAfter: 3, stageAfter: 1 });
  assert.deepEqual(calculateNextInterval('easy', 20, 3, defaults), { intervalAfter: 45, stageAfter: 4 });
});

test('easy recall beyond the final interval grows the interval', () => {
  assert.deepEqual(calculateNextInterval('easy', 45, 4, defaults), { intervalAfter: 68, stageAfter: 4 });
});

test('hint increases interval modestly without advancing schedule stage', () => {
  assert.deepEqual(calculateNextInterval('hint', 7, 2, defaults), { intervalAfter: 9, stageAfter: 2 });
});

test('failed recall resets to the first user-configured interval', () => {
  assert.deepEqual(calculateNextInterval('failed', 20, 3, [2, 5, 10]), { intervalAfter: 2, stageAfter: 0 });
});
