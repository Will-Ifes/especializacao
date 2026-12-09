import { startLocalCloud } from './local.mjs';
const cloud = await startLocalCloud({ log: (event) => console.log(JSON.stringify(event)) });
console.log(JSON.stringify({
  http: 'http://localhost:' + cloud.httpPort,
  https: 'https://localhost:' + cloud.tlsPort,
  ca: cloud.caFile,
}, null, 2));
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => { await cloud.close(); process.exit(0); });
}
