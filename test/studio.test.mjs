import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import ts from 'typescript';

const data = JSON.parse(readFileSync(new URL('../content/v21-studio.json', import.meta.url)));
for (const lab of data.labs) {
  test(lab.title, () => {
    const source = lab.language === 'ts' ? ts.transpileModule(lab.solution, {
      compilerOptions: { target:ts.ScriptTarget.ES2023, strict:true },
    }).outputText : lab.solution;
    const run = new Function('trace', source + '\nreturn resolve;')(() => {});
    for (const scenario of lab.cases) {
      assert.deepEqual(run(...scenario.call),scenario.expected,scenario.title);
    }
  });
}
