import assert from 'node:assert/strict';
import { test } from 'node:test';
import { objectClient, signPut } from '../labs/cloud/signed-put.mjs';

const accountId = '0123456789abcdef0123456789abcdef';
const credentials = {accessKeyId:'ACADEMYFAKE',secretAccessKey:'fictional-key-for-signer-without-network'};
const spec = {bucket:'academy-example-private',key:'academy-lab/demo',contentType:'text/plain'};

test('AWS SDK v3 assina PUT para S3 e R2 sem consultar a nuvem', async (t) => {
  for (const provider of ['s3','r2']) {
    const client = objectClient({provider,region:'us-east-1',accountId,credentials});
    t.after(() => client.destroy());
    const url = new URL(await signPut(client,spec));
    assert.equal(url.protocol,'https:');
    assert.match(url.hostname, provider === 's3' ? /\.amazonaws\.com$/ : /\.r2\.cloudflarestorage\.com$/);
    assert.match(url.pathname,/\/academy-lab\/demo$/);
    assert.equal(url.searchParams.get('X-Amz-Expires'),'120');
    assert.equal(url.searchParams.get('X-Amz-Algorithm'),'AWS4-HMAC-SHA256');
    assert.equal(url.searchParams.get('X-Amz-SignedHeaders'),'content-type;host');
    assert.match(url.searchParams.get('X-Amz-Signature'),/^[a-f0-9]{64}$/);
  }
});
test('intenção fora do prefixo, MIME e TTL de laboratório é rejeitada', async (t) => {
  const client = objectClient({provider:'s3',region:'us-east-1',credentials});
  t.after(() => client.destroy());
  for (const invalid of [{key:'outro-tenant/demo'},{contentType:'text/html'},{expiresIn:3600}]) {
    await assert.rejects(signPut(client,{...spec,...invalid}),/upload de laboratório inválida/);
  }
});
