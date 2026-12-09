export const protocolVersion = '2025-11-25';

const catalog = new Map([
  ['V16MCP01', 'Host, cliente e servidor no ciclo de vida MCP'],
  ['V16MCP02', 'Descoberta e chamada de uma ferramenta de leitura'],
  ['V16TS01', 'Da resposta HTTP ao tipo de domínio'],
]);

export const tool = {
  name: 'procurar_aula',
  description: 'Consulta um título em um catálogo fictício e fixo.',
  inputSchema: {
    type: 'object',
    properties: { id: { type: 'string', pattern: '^[A-Z0-9]{1,30}$' } },
    required: ['id'],
    additionalProperties: false,
  },
};

export function findLesson(id) {
  const title = catalog.get(id);
  return {
    content: [{ type: 'text', text: title || 'Aula não encontrada.' }],
    isError: !title,
  };
}
