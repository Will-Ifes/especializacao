function compilerWorker(libraries, version) {
  addEventListener('message', ({data:code}) => {
    try {
      const file = '/exercicio.ts';
      const harness = '/bancada.d.ts';
      const files = new Map(Object.entries(libraries));
      files.set(file,code);
      files.set(harness,'declare function trace(label: string, ...values: unknown[]): void;\n' +
        'declare function equal(actual: unknown, expected: unknown, label?: string): void;');
      let js = '';
      const options = { strict:true, skipLibCheck:true, lib:['lib.es2023.d.ts'], target:ts.ScriptTarget.ES2023, noEmitOnError:true,
        module:ts.ModuleKind.None, types:[], newLine:ts.NewLineKind.LineFeed };
      const normalize = (name) => name.startsWith('/') ? name : '/' + name;
      const readFile = (name) => files.get(normalize(name));
      const host = {
        getSourceFile(name, languageVersion) {
          const text = readFile(name);
          return text === undefined ? undefined : ts.createSourceFile(name,text,languageVersion,true);
        },
        getDefaultLibFileName: () => '/lib.es2023.d.ts',
        writeFile(name, data) { if (name.endsWith('.js')) js = data; },
        getCurrentDirectory: () => '/',
        getCanonicalFileName: normalize,
        useCaseSensitiveFileNames: () => true,
        getNewLine: () => '\n',
        fileExists: (name) => files.has(normalize(name)),
        readFile,
      };
      if (ts.version !== version) throw new Error('Versão inesperada do compilador.');
      const program = ts.createProgram([file,harness],options,host);
      const result = program.emit();
      const diagnostics = result.diagnostics.slice(0,20).map((item) => {
        const {line,character} = item.file && item.start !== undefined
          ? item.file.getLineAndCharacterOfPosition(item.start) : {line:-1,character:-1};
        return {line:line+1,column:character+1,code:item.code,text:ts.flattenDiagnosticMessageText(item.messageText,'\n')};
      });
      postMessage({js, diagnostics});
    } catch (error) {
      postMessage({error:String(error)});
    }
  }, {once:true});
}

function checkTypeScript(code, done) {
  let worker;
  let url;
  let cancelled = false;
  const stop = () => {
    cancelled = true;
    clearTimeout(timer);
    worker?.terminate();
    if (url) URL.revokeObjectURL(url);
  };
  function finish(result) {
    if (cancelled) return;
    stop();
    done(result);
  }
  const timer = setTimeout(() => finish({error:'A verificação do TypeScript excedeu 12 segundos.'}),12000);
  (async () => {
    try {
      const packed = document.getElementById('tsEngine').textContent.trim();
      const bytes = Uint8Array.from(atob(packed),(character) => character.charCodeAt(0));
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      const text = await new Response(stream).text();
      if (cancelled) return;
      const bootstrap = '\n;(' + compilerWorker.toString() + ')(tsLibraries, tsVersion);';
      url = URL.createObjectURL(new Blob([text,bootstrap],{type:'application/javascript'}));
      worker = new Worker(url);
      worker.onmessage = (event) => finish(event.data);
      worker.onerror = () => finish({error:'Falha ao iniciar o compilador offline.'});
      worker.postMessage(code);
    } catch (error) {
      finish({error:'O compilador offline não pôde ser aberto. ' + String(error)});
    }
  })();
  return stop;
}
