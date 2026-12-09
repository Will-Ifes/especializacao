import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyWindows, initialCards } from '../labs/deltas.mjs';

test('modelo de 10 mil cards aplica todos os deltas e publica por janela', () => {
  const deltas = [
    [{ id: 1, value: 11 }, { id: 42, value: 9 }, { id: 9999, value: 6 }],
    [],
    [{ id: 42, value: 10 }, { id: 1, value: 12 }],
  ];
  const correct = initialCards();
  const sampledFirst = initialCards();
  const snapshots = [];
  const expected = applyWindows(correct, deltas, {
    sampleBefore: false,
    onPublish: (snapshot) => snapshots.push(snapshot),
  });
  const lossy = applyWindows(sampledFirst, deltas, { sampleBefore: true, onPublish() {} });
  assert.deepEqual(expected, { received: 5, applied: 5, published: 2 });
  assert.deepEqual(lossy, { received: 5, applied: 2, published: 2 });
  assert.equal(correct.size, 10000);
  assert.equal(correct.get(42), 10);
  assert.equal(sampledFirst.get(42), 0);
  assert.equal(correct.get(9999), 6);
  assert.deepEqual(snapshots.map((snapshot) => snapshot[1]), [[1, 11], [1, 12]]);
});
