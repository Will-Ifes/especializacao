import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { protocolVersion } from './catalog.mjs';

export function connect() {
  const server = fileURLToPath(new URL('./server.mjs', import.meta.url));
  const processHandle = spawn(process.execPath, [server], { stdio: ['pipe', 'pipe', 'inherit'] });
  const pending = new Map();
  let nextId = 0;
  let closed = false;
  function fail(reason) {
    closed = true;
    for (const { reject, timer } of pending.values()) {
      clearTimeout(timer);
      reject(reason);
    }
    pending.clear();
  }
  processHandle.once('error', fail);
  processHandle.stdin.on('error', fail);
  processHandle.once('exit', () => fail(new Error('Servidor desconectado')));
  const output = createInterface({ input: processHandle.stdout, crlfDelay: Infinity });
  output.on('line', (line) => {
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      fail(new Error('Resposta JSON inválida'));
      processHandle.kill();
      return;
    }
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    clearTimeout(entry.timer);
    if (message.error) entry.reject(Object.assign(new Error(message.error.message), { code: message.error.code }));
    else entry.resolve(message.result);
  });
  const send = (message) => processHandle.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n');
  const request = (method, params) => new Promise((resolve, reject) => {
    if (closed) return reject(new Error('Conexão encerrada'));
    const id = ++nextId;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('Prazo de resposta excedido'));
    }, 3000);
    pending.set(id, { resolve, reject, timer });
    send({ id, method, params });
  });
  return {
    request,
    async initialize(version = protocolVersion) {
      const server = await request('initialize', {
        protocolVersion: version, capabilities: {},
        clientInfo: { name: 'academy-client', version: '1.0.0' },
      });
      if (server.protocolVersion !== version || !server.capabilities.tools) {
        throw new Error('Servidor incompatível com a sessão solicitada');
      }
      send({ method: 'notifications/initialized' });
      return server;
    },
    close() {
      fail(new Error('Conexão encerrada'));
      processHandle.stdin.end();
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const session = connect();
  try {
    await session.initialize();
    const { tools } = await session.request('tools/list');
    const reply = await session.request('tools/call', {
      name: tools[0].name, arguments: { id: process.argv[2] ?? 'V16MCP01' },
    });
    console.log(JSON.stringify(reply, null, 2));
    if (reply.isError) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    session.close();
  }
}
