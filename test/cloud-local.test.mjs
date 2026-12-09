import assert from 'node:assert/strict';
import { test } from 'node:test';
import https from 'node:https';
import { startLocalCloud } from '../labs/cloud/local.mjs';

function request(port, ca, { path = '/', servername = 'localhost' } = {}) {
  return new Promise((resolve, reject) => {
    const req = https.get({host:'127.0.0.1',port,ca,servername,path,agent:false}, (res) => {
      const certificate = res.socket.getPeerCertificate();
      const protocol = res.socket.getProtocol();
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (data) => { body += data; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body,
        serial:certificate.serialNumber, protocol }));
    });
    req.on('error', reject);
    req.setTimeout(3000, () => req.destroy(new Error('deadline')));
  });
}

test('hosting local: redirect, TLS autenticado, rota SPA e asset 404', async (t) => {
  const lab = await startLocalCloud();
  t.after(lab.close);
  const http = await fetch('http://127.0.0.1:' + lab.httpPort + '/orders/42?demo=1', { redirect: 'manual' });
  assert.equal(http.status, 308);
  assert.equal(http.headers.get('location'), 'https://localhost:' + lab.tlsPort + '/orders/42?demo=1');
  const page = await request(lab.tlsPort, lab.ca, { path: '/orders/42' });
  assert.equal(page.status, 200);
  assert.equal(page.protocol, 'TLSv1.3');
  assert.match(page.body, /Oficina/);
  assert.equal(page.headers['cache-control'], 'no-cache');
  assert.equal((await request(lab.tlsPort, lab.ca, { path: '/assets/missing.js' })).status, 404);
  const asset = await request(lab.tlsPort,lab.ca,{path:'/assets/academy.abc123.js'});
  assert.match(asset.headers['cache-control'], /immutable/);
  await assert.rejects(request(lab.tlsPort,lab.ca,{servername:'wrong.example.test'}),{code:'ERR_TLS_CERT_ALTNAME_INVALID'});
  await assert.rejects(request(lab.tlsPort,undefined),{code:'UNABLE_TO_VERIFY_LEAF_SIGNATURE'});
  lab.rotateCertificate();
  assert.notEqual((await request(lab.tlsPort, lab.ca)).serial, page.serial);
});

test('proxy local: readiness, distribuição, promoção e rollback observáveis', async (t) => {
  const logs = [];
  const lab = await startLocalCloud({ log: (event) => logs.push(event) });
  t.after(lab.close);
  const revision = async () => (await request(lab.tlsPort, lab.ca)).headers['x-academy-revision'];
  assert.deepEqual([await revision(), await revision()], ['v1-a','v1-b']);
  lab.setReady(lab.stable[0],false);
  assert.equal(await revision(),'v1-b');
  lab.setReady(lab.candidatePort,false);
  assert.equal(lab.promote(),false);
  assert.equal(await revision(),'v1-b');
  lab.setReady(lab.candidatePort,true);
  assert.equal(lab.promote(),true);
  assert.equal(await revision(),'v2');
  lab.rollback();
  assert.equal(await revision(),'v1-b');
  lab.setReady(lab.stable[1],false);
  const incident = await request(lab.tlsPort,lab.ca);
  assert.equal(incident.status,503);
  assert.deepEqual(logs.at(-1),{id:incident.headers['x-request-id'],status:503,cause:'no-ready-origin'});
});
