import assert from 'node:assert/strict';
import { test } from 'node:test';
import { connect } from '../labs/mcp/client.mjs';

test('cliente e servidor negociam capacidades e chamam uma ferramenta por stdio', async (context) => {
  const session = connect();
  context.after(() => session.close());
  await assert.rejects(session.request('tools/list'), { code: -32000 });
  const handshake = await session.initialize();
  assert.deepEqual(handshake.capabilities, { tools: {} });
  const { tools } = await session.request('tools/list');
  assert.equal(tools.length, 1);
  assert.equal(tools[0].inputSchema.additionalProperties, false);
  const call = (id) => session.request('tools/call', { name: tools[0].name, arguments: { id } });
  const [found, missing] = await Promise.all([call('V16MCP01'), call('INEXISTENTE')]);
  assert.match(found.content[0].text, /ciclo de vida MCP/);
  assert.equal(found.isError, false);
  assert.equal(missing.isError, true);
  await assert.rejects(call('id inválido'), { code: -32602 });
});

test('cliente rejeita versão negociada diferente da versão solicitada', async (context) => {
  const session = connect();
  context.after(() => session.close());
  await assert.rejects(session.initialize('1900-01-01'), /incompatível/);
});
