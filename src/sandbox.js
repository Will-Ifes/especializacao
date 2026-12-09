function workerProgram() {
  addEventListener('message', async ({ data, ports }) => {
    const port = ports[0];
    if (!port) return;
    const send = port.postMessage.bind(port);
    const stringify = JSON.stringify.bind(JSON);
    let lines = 0;
    let assertions = 0;
    const printable = (value) => {
      if (value === undefined) return 'undefined';
      if (typeof value === 'string') return value.slice(0, 800);
      if (typeof value === 'bigint') return String(value) + 'n';
      if (typeof value === 'number' && !Number.isFinite(value)) return String(value);
      try {
        return (stringify(value) ?? String(value)).slice(0, 800);
      } catch {
        return '[valor não serializável]';
      }
    };
    const trace = (label, ...values) => {
      if (lines++ < 40) send({ kind: 'trace', value: [label, ...values].map(printable).join(' · ') });
    };
    function sameValue(actual, expected) {
      if (Object.is(actual, expected)) return true;
      if (!actual || !expected || typeof actual !== 'object' || typeof expected !== 'object') return false;
      if (Array.isArray(actual) !== Array.isArray(expected)) return false;
      if (Array.isArray(actual) && actual.length !== expected.length) return false;
      const isRecord = (value) => Object.getPrototypeOf(value) === null || Object.getPrototypeOf(value) === Object.prototype;
      if (!Array.isArray(actual) && (!isRecord(actual) || !isRecord(expected))) return false;
      const keys = Object.keys(actual);
      return keys.length === Object.keys(expected).length &&
        keys.every((key) => Object.hasOwn(expected, key) && sameValue(actual[key], expected[key]));
    }
    function equal(actual, expected, label = 'Verificação') {
      assertions++;
      if (!sameValue(actual, expected)) {
        throw new Error(label + ': esperado ' + printable(expected) + ', recebido ' + printable(actual));
      }
    }
    const handlers = {
      correct: (state, input) => input.requestId === state.requestId ? input : state,
      'accept-all': (_state, input) => input,
      'ignore-all': (state) => state,
    };
    try {
      const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
      const runner = new AsyncFunction('trace', 'equal', 'console',
        '"use strict";\n' + data.code + '\n' + (data.entry ? 'return ' + data.entry + ';' : ''));
      const fn = await runner(trace, equal, {
        log: (...values) => trace('log', ...values),
        warn: (...values) => trace('aviso', ...values),
        error: (...values) => trace('erro', ...values),
      });
      if (data.inspect) {
        const result = await fn(...data.inspect);
        send({ kind: 'inspect', value: (stringify(result) ?? printable(result)).slice(0,4000) });
      }
      let failures = 0;
      for (const test of data.cases) {
        try {
          const args = test.call.map((value) => value?.signature && Object.hasOwn(handlers, value.signature) ? handlers[value.signature] : value);
          const actual = await fn(...args);
          equal(actual, test.expected, test.title);
          send({ kind: 'case', title: test.title, passed: true, value: printable(actual) });
        } catch (error) {
          failures++;
          send({ kind: 'case', title: test.title, passed: false, value: printable(error?.message ?? error) });
        }
      }
      send({ kind: 'done', passed: failures === 0, assertions });
    } catch (error) {
      send({ kind: 'error', value: printable(error?.stack ?? error) });
    }
  }, { once: true });
}

function frameProgram(workerSource) {
  addEventListener('message', ({ source, data, ports }) => {
    if (source !== parent || !ports[0]) return;
    const outerPort = ports[0];
    let url;
    try {
      const channel = new MessageChannel();
      const policy = 'application/javascript';
      url = URL.createObjectURL(new Blob([workerSource], { type: policy }));
      const worker = new Worker(url);
      const finish = (result) => {
        outerPort.postMessage(result);
        worker.terminate();
        URL.revokeObjectURL(url);
      };
      channel.port1.onmessage = ({ data: result }) => {
        if (result?.kind === 'done' || result?.kind === 'error') finish(result);
        else outerPort.postMessage(result);
      };
      worker.onerror = () => finish({ kind: 'error', value: 'Falha ao iniciar a execução isolada.' });
      worker.postMessage(data, [channel.port2]);
    } catch (error) {
      if (url) URL.revokeObjectURL(url);
      outerPort.postMessage({ kind: 'error', value: String(error) });
    }
  }, { once: true });
}

function runIsolated(request, host, onMessage) {
  const frame = document.createElement('iframe');
  frame.title = 'Executor isolado de JavaScript';
  frame.hidden = true;
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.referrerPolicy = 'no-referrer';
  const source = '(' + workerProgram.toString() + ')();';
  const frameSource = '(' + frameProgram.toString() + ')(' + JSON.stringify(source) + ');';
  frame.srcdoc = '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
    "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; worker-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none'" +
    '"><scr' + 'ipt>' + frameSource + '</scr' + 'ipt>';
  const channel = new MessageChannel();
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    channel.port1.close();
    channel.port2.close();
    frame.remove();
  };
  const timer = setTimeout(() => {
    stop();
    onMessage({ kind: 'error', value: 'O tempo de execução foi excedido (4 s). Procure loops sem saída ou operações pendentes.' });
  }, 4000);
  channel.port1.onmessage = ({ data }) => {
    if (stopped) return;
    if (data.kind === 'done' || data.kind === 'error') stop();
    onMessage(data);
  };
  frame.addEventListener('load', () => {
    if (!stopped) frame.contentWindow.postMessage(request,'*',[channel.port2]);
  }, { once: true });
  host.append(frame);
  return stop;
}

function visualPreview(frame, html, css) {
  const template = document.createElement('template');
  template.innerHTML = html;
  const allowed = new Set('main section article header footer nav div span p h1 h2 h3 h4 ul ol li dl dt dd strong em small label input select option button output fieldset legend details summary table thead tbody tr td th br hr pre code'.split(' '));
  const attrs = new Set('id class type for name value placeholder role aria-label aria-labelledby aria-describedby aria-live aria-expanded aria-current selected disabled checked open'.split(' '));
  const clean = document.createElement('template');
  function append(parent, nodes) {
    for (const node of nodes) {
      if (node.nodeType === Node.TEXT_NODE) { parent.append(document.createTextNode(node.textContent)); continue; }
      if (node.nodeType !== Node.ELEMENT_NODE || !allowed.has(node.localName)) continue;
      const element = document.createElement(node.localName);
      for (const { name, value } of node.attributes) {
        if (attrs.has(name)) element.setAttribute(name, value);
      }
      append(element, node.childNodes);
      parent.append(element);
    }
  }
  append(clean.content, template.content.childNodes);
  frame.srcdoc = '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta http-equiv="Content-Security-Policy" content="' +
    "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'" +
    '"><title>Visualização HTML e CSS</title><style>' + css.replace(/<\//g, '<\\/') +
    '</style><body>' + clean.innerHTML + '</body></html>';
}
