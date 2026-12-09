import { build } from 'vite';
import { fileURLToPath } from 'node:url';

const result = await build({
  configFile: false,
  logLevel: 'silent',
  publicDir: false,
  define: {'process.env.NODE_ENV': JSON.stringify('production')},
  build: {
    write: false,
    lib: {
      entry: fileURLToPath(new URL('../src/studio-react.js', import.meta.url)),
      name: 'AcademyStudioReact',
      formats: ['iife'],
    },
  },
});
const output = Array.isArray(result) ? result[0].output : result.output;
const chunks = output.filter((file) => file.type === 'chunk');
if (chunks.length !== 1 || chunks[0].dynamicImports.length) throw new Error('React preview must be a single offline script.');
process.stdout.write(chunks[0].code);
