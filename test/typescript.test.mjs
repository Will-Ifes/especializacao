import assert from 'node:assert/strict';
import { readFile, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

test('exemplos TypeScript compilam em strict e validam entradas e estados', async () => {
  const content = JSON.parse(await readFile(new URL('../content/v16.json', import.meta.url), 'utf8'));
  const [parser, states] = content[0].lessons;
  const project = await mkdtemp(join(tmpdir(), 'academy-ts-'));
  try {
    const file = join(project, 'lesson.ts');
    const code = parser.code + '\n' + states.code;
    await writeFile(file, code);
    const options = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, skipLibCheck: true };
    const diagnostics = ts.getPreEmitDiagnostics(ts.createProgram([file], options));
    assert.deepEqual(diagnostics.map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n')), []);
    const { outputText } = ts.transpileModule(code, { compilerOptions: options });
    const scope = vm.createContext({});
    vm.runInContext(outputText, scope);
    assert.equal(scope.lerOrdem({ id: 'os-1', totalCentavos: 0 }).totalCentavos, 0);
    for (const totalCentavos of ['0', null, 1.5, -1, 2 ** 53]) {
      assert.throws(() => scope.lerOrdem({ id: 'os-1', totalCentavos }), /Campos da ordem/);
    }
    assert.throws(() => scope.lerOrdem(null), /Resposta da ordem/);
    assert.equal(scope.rotulo({ status: 'pronta', dados: [] }), 'Sem resultados');
    await writeFile(file, code.replace("| { status: 'ociosa' }", "| { status: 'ociosa' } | { status: 'atualizando' }"));
    const missingCase = ts.getPreEmitDiagnostics(ts.createProgram([file], options));
    assert.ok(missingCase.some((diagnostic) => diagnostic.code === 2322));
  } finally {
    await rm(project, { recursive: true, force: true });
  }
});
