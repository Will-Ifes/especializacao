import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const content = async (file) => JSON.parse(await readFile(new URL('../content/' + file,import.meta.url),'utf8'));
const study = await content('v20-study.json');
const verifierInputs = {
  correct: (state, input) => state.requestId === input.requestId ? input : state,
  'accept-all': (_state, input) => input,
  'ignore-all': (state) => state,
};

test('todos os exemplos resolvidos de JavaScript passam nos casos da bancada', async () => {
  for (const exercise of (await content('v19-lab.json')).filter((entry) => entry.cases)) {
    const step = study.find(({ id }) => id === exercise.id);
    const compile = vm.compileFunction(step.solution + '\nreturn ' + exercise.entry + ';',['trace']);
    const worked = compile(() => {});
    for (const sample of exercise.cases) {
      const args = sample.call.map((arg) => arg?.signature ? verifierInputs[arg.signature] : arg);
      assert.deepEqual(await worked(...args), sample.expected, exercise.id + ' · ' + sample.title);
    }
  }
});

test('o exemplo TypeScript prioritário compila em modo estrito sem dependências', async () => {
  const source = (await content('v18-priority.json')).flatMap(({ lessons }) => lessons)
    .find(({ id }) => id === 'V18TS01').code;
  const name = 'academy-parser.ts';
  const options = { strict:true, noEmit:true, skipLibCheck:true, types:[], target:ts.ScriptTarget.ES2022 };
  const host = ts.createCompilerHost(options);
  const original = host.getSourceFile.bind(host);
  host.getSourceFile = (file, version, ...rest) => file === name
    ? ts.createSourceFile(file,source,version,true) : original(file,version,...rest);
  const checked = ts.createProgram([name],options,host);
  assert.deepEqual(ts.getPreEmitDiagnostics(checked).map(({ messageText }) => ts.flattenDiagnosticMessageText(messageText,' ')), []);
});
