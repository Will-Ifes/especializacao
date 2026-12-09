import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseOrders, reduceOrders } from './starter/orders.ts';
import { initialState } from './src/orders.ts';

const first = { id:'42', description:'Filtro', status:'aberta' };
test('etapa 2: parser aceita contrato válido e lista vazia', () => {
  assert.deepEqual(parseOrders([first]),[first]);
  assert.deepEqual(parseOrders([]),[]);
});
test('etapa 2: parser rejeita dados malformados e IDs repetidos', () => {
  for (const input of [[first,first],null,[{...first,status:'invalido'}],[{...first,description:''}]]) {
    assert.throws(() => parseOrders(input),TypeError);
  }
});
test('etapa 4: rejeita resposta antiga e atualiza com a busca corrente', () => {
  const pending = reduceOrders(reduceOrders(initialState,{type:'start',requestId:1}),{type:'start',requestId:2});
  assert.equal(reduceOrders(pending,{type:'resolve',requestId:1,orders:[first]}),pending);
  assert.deepEqual(reduceOrders(pending,{type:'resolve',requestId:2,orders:[first]}),
    {kind:'ready',requestId:2,orders:[first]});
});
