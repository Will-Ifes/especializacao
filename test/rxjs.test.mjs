import assert from 'node:assert/strict';
import { test } from 'node:test';
import { auditTime, concatMap, map, scan, switchMap, tap } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { initialCards } from '../labs/deltas.mjs';

test('auditTime real reduz a cadência de apresentação depois de scan', () => {
  const scheduler = new TestScheduler((actual, expected) => assert.deepEqual(actual, expected));
  let received = 0;
  let applied = 0;
  let published = 0;
  const store = initialCards();
  scheduler.run(({ cold, expectObservable }) => {
    const deltas = cold('a-b-c------d-e------|', {
      a: [1, 8], b: [42, 3], c: [9999, 4], d: [42, 5], e: [1, 9],
    });
    const values = deltas.pipe(
      tap(() => received++),
      scan((state, [id, value]) => {
        applied++;
        state.set(id, value);
        return state;
      }, store),
      auditTime(5, scheduler),
      map((state) => [state.get(1), state.get(42), state.get(9999)]),
      tap(() => published++),
    );
    expectObservable(values).toBe('-----x----------y---|', {
      x: [8, 3, 4], y: [9, 5, 4],
    });
  });
  assert.deepEqual([store.size, received, applied, published], [10000, 5, 5, 2]);
});


test('switchMap descarta busca obsoleta e concatMap preserva duas gravações', () => {
  const scheduler = new TestScheduler((actual, expected) => assert.deepEqual(actual, expected));
  scheduler.run(({cold,expectObservable}) => {
    const actions = cold('a-b----|');
    const request = (key) => key === 'a' ? cold('----x|') : cold('--y|');
    expectObservable(actions.pipe(switchMap(request))).toBe('----y--|');
    expectObservable(actions.pipe(concatMap(request))).toBe('----x--y|');
  });
});
