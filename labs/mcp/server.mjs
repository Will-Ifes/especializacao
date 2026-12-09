import { createInterface } from 'node:readline';
import { findLesson, protocolVersion, tool } from './catalog.mjs';

let phase = 'new';

function respond(id, body) {
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, ...body }) + '\n');
}

function error(id, code, message) {
  respond(id, { error: { code, message } });
}

function handleLine(line) {
  let request;
  try {
    request = JSON.parse(line);
  } catch {
    return error(null, -32700, 'JSON inválido');
  }
  const id = request?.id ?? null;
  if (request?.jsonrpc !== '2.0' || typeof request.method !== 'string') {
    return error(id, -32600, 'Requisição inválida');
  }
  if (!Object.hasOwn(request, 'id')) {
    if (request.method === 'notifications/initialized' && phase === 'initializing') phase = 'ready';
    return;
  }
  if (typeof id !== 'string' && typeof id !== 'number') {
    return error(null, -32600, 'ID inválido');
  }
  if (request.method === 'ping') return respond(id, { result: {} });
  if (phase === 'new' && request.method === 'initialize') {
    const params = request.params;
    if (typeof params?.protocolVersion !== 'string' || typeof params.clientInfo?.name !== 'string' ||
        typeof params.clientInfo.version !== 'string' || !params.capabilities ||
        Array.isArray(params.capabilities) || typeof params.capabilities !== 'object') {
      return error(id, -32602, 'Inicialização inválida');
    }
    phase = 'initializing';
    return respond(id, { result: {
      protocolVersion,
      capabilities: { tools: {} },
      serverInfo: { name: 'academy-catalog', version: '1.0.0' },
    } });
  }
  if (phase !== 'ready') return error(id, -32000, 'Sessão não inicializada');
  if (request.method === 'tools/list') return respond(id, { result: { tools: [tool] } });
  if (request.method !== 'tools/call') return error(id, -32601, 'Método indisponível');
  const { name, arguments: args } = request.params ?? {};
  if (name !== tool.name || !args || Object.keys(args).length !== 1 ||
      typeof args.id !== 'string' || !/^[A-Z0-9]{1,30}$/.test(args.id)) {
    return error(id, -32602, 'Nome ou argumentos da ferramenta inválidos');
  }
  respond(id, { result: findLesson(args.id) });
}

const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
input.on('line', handleLine);
