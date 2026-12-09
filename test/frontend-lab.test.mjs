import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialState, parseOrders, reduceOrders } from '../labs/frontend/src/orders.ts';

const order = { id: '42', description: 'Freios', status: 'aberta' };
const start = (state, requestId) => reduceOrders(state, { type:'start',requestId });
const resolve = (state, requestId, orders) => reduceOrders(state,{type:'resolve',requestId,orders});

test('parser mantém dados válidos e aceita a lista vazia', () => {
  assert.deepEqual(parseOrders([order]), [order]);
  assert.deepEqual(parseOrders([]), []);
});
test('parser rejeita entrada incompatível, campos vazios e ID repetido', () => {
  for (const input of [null, {}, [null], [{...order,status:'outro'}], [{...order,description:' '}],
    [{...order,id:''}], [order,order]]) {
    assert.throws(() => parseOrders(input), TypeError);
  }
});
test('resposta antiga não altera a nova busca nem o resultado já exibido', () => {
  const loading = start(start(initialState, 1), 2);
  assert.equal(resolve(loading,1,[order]),loading);
  const latest = resolve(loading,2,[{...order,id:'43'}]);
  assert.deepEqual(latest,{kind:'ready',requestId:2,orders:[{...order,id:'43'}]});
  assert.equal(resolve(latest,1,[order]),latest);
  assert.equal(start(latest,1),latest);
});
test('falha antiga não substitui resultado e erro atual conserva regra de retry', () => {
  const loading = start(start(initialState,1),2);
  const reject = (requestId, canRetry) => ({type:'reject',requestId,message:'Falhou',canRetry});
  assert.equal(reduceOrders(loading,reject(1,true)),loading);
  assert.deepEqual(reduceOrders(loading,reject(2,true)),{kind:'error',requestId:2,message:'Falhou',canRetry:true});
  assert.deepEqual(reduceOrders(loading,reject(2,false)),{kind:'error',requestId:2,message:'Falhou',canRetry:false});
  assert.deepEqual(resolve(loading,2,[]),{kind:'empty',requestId:2});
});
