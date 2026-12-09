import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

test('cliente do SDK oficial encontra e chama o servidor didático', async (context) => {
  const server = fileURLToPath(new URL('../labs/mcp/server.mjs', import.meta.url));
  const client = new Client({ name: 'academy-sdk-test', version: '1.0.0' });
  const transport = new StdioClientTransport({ command: process.execPath, args: [server] });
  context.after(() => client.close());
  await client.connect(transport);
  const { tools } = await client.listTools();
  assert.equal(tools[0].name, 'procurar_aula');
  const result = await client.callTool({
    name: 'procurar_aula',
    arguments: { id: 'V16MCP02' },
  });
  assert.match(result.content[0].text, /ferramenta de leitura/);
});
