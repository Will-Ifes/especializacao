import http from 'node:http';
import https from 'node:https';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

const execute = promisify(execFile);
const landing = '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Academy</title><h1>Oficina de laboratório</h1></html>';

const origin = (name) => http.createServer((request, response) => {
  response.setHeader('x-academy-revision', name);
  if (request.url === '/health/ready') return response.end('ready');
  if (request.url === '/assets/academy.abc123.js') {
    response.setHeader('cache-control', 'public, max-age=31536000, immutable');
    response.setHeader('content-type', 'application/javascript');
    return response.end('export const lab = true;');
  }
  if (request.url === '/' || /^\/orders\/\d+$/.test(request.url)) {
    response.setHeader('cache-control', 'no-cache');
    response.setHeader('content-type', 'text/html; charset=utf-8');
    return response.end(landing);
  }
  response.writeHead(404).end('not found');
});

async function listen(server) {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return server.address().port;
}

async function stop(server) {
  await new Promise((resolve) => server.close(resolve));
}

async function issue(directory, suffix, serial) {
  const key = join(directory, suffix + '.key');
  const csr = join(directory, suffix + '.csr');
  const crt = join(directory, suffix + '.crt');
  await execute('openssl', ['req','-new','-newkey','rsa:2048','-nodes','-keyout',key,'-out',csr,
    '-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost']);
  await execute('openssl', ['x509','-req','-in',csr,'-CA',join(directory,'ca.crt'),
    '-CAkey',join(directory,'ca.key'),'-set_serial',serial,'-out',crt,'-days','1','-copy_extensions','copy']);
  return { key: await readFile(key), cert: await readFile(crt), minVersion: 'TLSv1.3' };
}

export async function startLocalCloud({ log = () => {} } = {}) {
  const temp = await mkdtemp(join(tmpdir(), 'academy-cloud-'));
  const servers = [];
  const close = async () => {
    await Promise.all(servers.map(stop));
    await rm(temp, { recursive: true, force: true });
  };
  try {
    await execute('openssl', ['req','-x509','-newkey','rsa:2048','-nodes','-keyout',join(temp,'ca.key'),
      '-out',join(temp,'ca.crt'),'-days','1','-subj','/CN=Academy Local CA',
      '-addext','basicConstraints=critical,CA:true']);
    const first = await issue(temp, 'first', '10');
    const second = await issue(temp, 'second', '11');
    const a = origin('v1-a');
    const b = origin('v1-b');
    const candidate = origin('v2');
    servers.push(a,b,candidate);
    const stable = await Promise.all([listen(a), listen(b)]);
    const candidatePort = await listen(candidate);
    const unhealthy = new Set();
    let active = stable;
    let index = 0;
    const proxy = https.createServer(first, (req,res) => {
      const id = randomUUID();
      const targets = active.filter((port) => !unhealthy.has(port));
      res.setHeader('x-request-id',id);
      if (!targets.length) {
        log({ id, status: 503, cause: 'no-ready-origin' });
        return res.writeHead(503).end('no ready origin');
      }
      const port = targets[index++ % targets.length];
      const upstream = http.request({
        host:'127.0.0.1', port, method:req.method, path:req.url, timeout:1000,
      }, (reply) => {
        log({ id, status:reply.statusCode, revision:reply.headers['x-academy-revision'] });
        res.writeHead(reply.statusCode, reply.headers);
        reply.pipe(res);
      });
      upstream.once('timeout', () => upstream.destroy(new Error('deadline')));
      upstream.once('error', () => {
        log({ id, status:502, cause:'upstream-unavailable' });
        if (!res.headersSent) res.writeHead(502).end('upstream unavailable');
        else res.destroy();
      });
      req.pipe(upstream);
    });
    servers.push(proxy);
    const tlsPort = await listen(proxy);
    const redirect = http.createServer((req, res) => {
      // Fixed canonical host prevents a client-supplied Host header from changing the redirect.
      const target = new URL('https://localhost:' + tlsPort);
      target.pathname = req.url.split('?')[0];
      target.search = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
      res.writeHead(308, { location: target.href }).end();
    });
    servers.push(redirect);
    return {
      httpPort: await listen(redirect), tlsPort, caFile: join(temp,'ca.crt'),
      ca: await readFile(join(temp,'ca.crt')), close,
      setReady(port, ready) { if (ready) unhealthy.delete(port); else unhealthy.add(port); },
      stable, candidatePort,
      promote() {
        if (unhealthy.has(candidatePort)) return false;
        active = [candidatePort];
        return true;
      },
      rollback() { active = stable; },
      rotateCertificate() { proxy.setSecureContext(second); },
    };
  } catch (error) {
    await close();
    throw error;
  }
}
