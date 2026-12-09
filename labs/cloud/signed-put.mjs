import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export function objectClient({ provider, region, accountId, credentials }) {
  if (provider === 's3') return new S3Client({region,credentials});
  if (provider !== 'r2' || !/^[a-f0-9]{32}$/i.test(accountId)) {
    throw new TypeError('Use s3 ou r2 com um ID de conta Cloudflare válido.');
  }
  return new S3Client({region:'auto',endpoint:'https://' + accountId + '.r2.cloudflarestorage.com',credentials});
}

export async function signPut(client, { bucket, key, contentType, expiresIn = 120 }) {
  if (!bucket || !/^academy-lab\/[a-z0-9-]+$/.test(key) ||
      !['text/plain', 'application/octet-stream'].includes(contentType) ||
      !Number.isInteger(expiresIn) || expiresIn < 1 || expiresIn > 120) {
    throw new TypeError('Intenção de upload de laboratório inválida.');
  }
  return getSignedUrl(client,
    new PutObjectCommand({Bucket:bucket,Key:key,ContentType:contentType}),
    {expiresIn,signableHeaders:new Set(['content-type'])});
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv[2] !== '--upload-authorized') {
    console.log('Para upload real autorizado: node labs/cloud/signed-put.mjs --upload-authorized ./arquivo-ficticio.txt');
  } else {
    const { ACADEMY_STORAGE_PROVIDER:provider, ACADEMY_STORAGE_REGION:region,
      ACADEMY_R2_ACCOUNT_ID:accountId, ACADEMY_STORAGE_BUCKET:bucket } = process.env;
    const key = 'academy-lab/' + randomUUID();
    const client = objectClient({provider,region,accountId});
    try {
      const body = await readFile(process.argv[3]);
      const contentType = 'text/plain';
      const url = await signPut(client,{bucket,key,contentType});
      const response = await fetch(url,{method:'PUT',headers:{'content-type':contentType},
        body,signal:AbortSignal.timeout(15000)});
      if (!response.ok) throw new Error('PUT respondeu HTTP ' + response.status);
      const result = await client.send(new HeadObjectCommand({Bucket:bucket,Key:key}),
        {abortSignal:AbortSignal.timeout(15000)});
      if (result.ContentLength !== body.length) throw new Error('Tamanho armazenado inesperado');
      console.log(JSON.stringify({provider,key,bytes:result.ContentLength}));
    } finally { client.destroy(); }
  }
}
