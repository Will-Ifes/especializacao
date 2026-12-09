const visualHTML = `<main>
  <h1>Ordens da oficina</h1>
  <label for="status">Status</label>
  <select id="status"><option>Todos</option><option>Em andamento</option></select>
  <p role="status">2 ordens encontradas</p>
  <ul><li><button>Revisão de freios</button></li><li><button>Troca de filtro</button></li></ul>
</main>`;
const visualCSS = `* { box-sizing: border-box; }
body { font: 16px/1.5 system-ui, sans-serif; background: #edf3f5; color: #173241; }
main { width: min(100%, 38rem); margin: auto; padding: 1rem; }
ul { display: grid; gap: .5rem; list-style: none; padding: 0; }
button, select { min-height: 44px; padding: .45rem .7rem; font: inherit; }
:focus-visible { outline: 3px solid #61418c; outline-offset: 2px; }`;

function practiceFor(id) {
  return ACADEMY_LAB.find((entry) => entry.id === id);
}

function practiceStatus(id) {
  const target = practiceFor(id);
  const saved = state.practiceResults?.[id];
  if (!target || !saved) return 'Prática pendente';
  const hasTests = !!target.cases?.length;
  if (target.manual && !saved.evidence) return saved.passed ? 'Testes passaram · falta evidência' : 'Evidência pendente';
  if (hasTests && !saved.passed) return 'Testes pendentes';
  return hasTests ? 'Testes passaram' + (target.manual ? ' · evidência registrada' : '') : 'Evidência registrada';
}

function practiceSection(lesson) {
  const target = practiceFor(lesson.id);
  if (!target) return '';
  return section('Prática desta etapa', `
    <p>${esc(target.step)}</p>
    <p><strong>${esc(practiceStatus(lesson.id))}</strong></p>
    <button data-bench="${esc(lesson.id)}">Abrir prática desta etapa</button>`);
}

function renderWorkbench(id) {
  const target = practiceFor(id);
  const isLogic = !target || !!target.cases;
  const result = state.practiceResults?.[id];
  const draftId = target?.id ?? 'free';
  const step = studyFor(id);
  $('#main').innerHTML = `<section class="study-hero">
    <h1>${esc(target?.title ?? 'Bancada de código')}</h1>
    <p>${esc(target?.step ?? 'Teste JavaScript com exemplos e saída de depuração. Crie também uma prévia HTML e CSS em larguras diferentes.')}</p>
    <p id="draftStatus" role="status">${state.benchDrafts[draftId] ? 'Rascunho restaurado.' : 'O rascunho é salvo enquanto você edita.'}</p>
    <div class="row">${target ? `<button data-lesson="${esc(target.id)}">Voltar à aula</button>` : ''}
      <button data-page="prioritypath">Percurso React e TypeScript</button>
      <button data-page="workbench">Bancada livre</button>
    </div>
  </section>
  ${isLogic || !target || target.mode === 'visual' ? '<div id="benchWorkspace"><div id="benchActions" class="workshop-console row"></div>' : ''}
  ${isLogic ? `<section class="section"><h2>JavaScript, testes e depuração</h2>
    <div id="benchLogicCode">
    <p>Use <code>trace("etapa", valor)</code> ou <code>console.log(valor)</code> para acompanhar dados. No modo livre, use <code>equal(resultado, esperado, "nome")</code> para verificar uma hipótese. A execução é local e dura até 4 segundos.</p>
    ${step ? `<details><summary>Exemplo resolvido</summary><p>${esc(step.instruction)}</p>
      <pre><code>${esc(step.solution)}</code></pre><button id="labRunWorked">Executar exemplo resolvido</button>
      <p>${esc(step.expected)}</p></details>` : ''}
    ${target?.hint ? `<details><summary>Ver dica</summary><p>${esc(target.hint)}</p></details>` : ''}
    <label for="labCode">Código JavaScript</label>
    <textarea id="labCode" rows="10" spellcheck="false" maxlength="16000"></textarea>
    <div class="row"><button id="labRun" class="primary">Executar e testar</button><button id="labStop" disabled>Interromper</button>
      <button id="labReset">Restaurar exemplo</button></div>
    </div><div id="benchLogicResult">
    <p id="labSummary" role="status"></p><ol id="labCases"></ol><details open><summary>Console e rastreamento</summary>
      <pre id="labConsole" tabindex="0" aria-label="Console e rastreamento"></pre></details>
    </div><div id="runnerHost"></div>
  </section>` : ''}
  ${!target || target.mode === 'visual' ? `<section class="section"><h2>Prévia HTML e CSS</h2>
    <p>Experimente alterações de layout e conteúdo. A prévia aceita marcação e estilos locais e permite testar foco com o teclado.</p>
    <div class="bench-editors" id="benchVisualCode"><label>HTML<textarea id="benchHTML" rows="9" spellcheck="false" maxlength="16000"></textarea></label>
    <label>CSS<textarea id="benchCSS" rows="9" spellcheck="false" maxlength="16000"></textarea></label></div>
    <div id="benchVisualPreview"><div class="row"><label>Largura da prévia <select id="benchSize"><option value="360">360 px</option><option value="768">768 px</option><option value="100%">Disponível</option></select></label>
    <button id="benchPreview" class="primary">Atualizar prévia</button></div>
    <div class="bench-preview"><iframe title="Prévia visual HTML e CSS" sandbox referrerpolicy="no-referrer"></iframe></div></div>
  </section>` : ''}
  ${isLogic || !target || target.mode === 'visual' ? '</div>' : ''}
  ${target?.manual ? `<section class="section"><h2>Evidência manual da etapa</h2>
    <p>${esc(target.manual)}</p><label for="benchEvidence">O que você verificou e qual foi o resultado?</label>
    <textarea id="benchEvidence" rows="5" maxlength="4000">${esc(result?.evidence ?? '')}</textarea>
    <button id="benchSave">Salvar evidência</button><p id="benchSaved" role="status"></p>
  </section>` : ''}`;
  if (target?.terms.length) {
    const terms = document.createElement('div');
    terms.className = 'row';
    terms.append(...target.terms.map((term) =>
      glossaryButton(term, termIndex().names.get(glossaryKey(term)))));
    $('.study-hero', $('#main')).append(terms);
  }
  let workshop;
  if (isLogic) bindRunner(target,draftId,step,() => workshop?.show('result'));
  if (!target || target.mode === 'visual') {
    bindDraft(draftId,'html',$('#benchHTML'),visualHTML);
    bindDraft(draftId,'css',$('#benchCSS'),visualCSS);
    const frame = $('.bench-preview iframe');
    const render = () => {
      const size = $('#benchSize').value;
      frame.style.width = size === '100%' ? size : size + 'px';
      visualPreview(frame, $('#benchHTML').value, $('#benchCSS').value);
    };
    $('#benchPreview').onclick = () => { render(); workshop?.show('preview'); };
    $('#benchSize').onchange = render;
    render();
  }
  if (!isLogic) stopLab = flushDrafts;
  const actions = $('#benchActions');
  if (actions) {
    const groups = [['#benchLogicCode','code'],['#benchLogicResult','result'],['#benchVisualCode','code'],['#benchVisualPreview','preview']]
      .filter(([selector]) => $(selector)).map(([selector,key]) => {
        const element = $(selector);
        element.dataset.workshopPanel = key;
        return [element,[key]];
      });
    const options = ['code','preview','result'].filter((key) => groups.some(([,keys]) => keys.includes(key)));
    workshop = mobileWorkshop(draftId,groups,undefined,options);
    actions.append(workshop.nav,...['#labRun','#labStop','#benchPreview'].map((selector) => $(selector)).filter(Boolean));
  }
  if (target?.manual) {
    bindDraft(draftId,'evidence',$('#benchEvidence'),result?.evidence ?? '');
    $('#benchSave').onclick = () => {
      const evidence = $('#benchEvidence').value.trim();
      if (!evidence) { $('#benchSaved').textContent = 'Descreva o que verificou antes de salvar.'; return; }
      state.practiceResults[id] = { ...state.practiceResults[id], evidence, at: Date.now() };
      persist();
      $('#benchSaved').textContent = 'Evidência registrada neste navegador.';
    };
  }
}

function bindRunner(target, draftId, step, showResult) {
  const editor = $('#labCode');
  const run = $('#labRun');
  const stop = $('#labStop');
  const summary = $('#labSummary');
  const consoleView = $('#labConsole');
  const results = $('#labCases');
  const example = target?.starter ?? 'const orders = ["aberta", "concluida"];\nconst visible = orders.filter(status => status === "aberta");\ntrace("ordens visíveis", visible);\nequal(visible, ["aberta"], "Filtragem");';
  bindDraft(draftId,'js',editor,example);
  let cleanup = () => {};
  stopLab = () => { cleanup(); flushDrafts(); };
  const idle = () => { run.disabled = false; stop.disabled = true; };
  stop.onclick = () => { cleanup(); idle(); summary.textContent = 'Execução interrompida.'; };
  $('#labReset').onclick = () => {
    if (editor.value !== example && !confirm('Substituir seu rascunho JavaScript pelo exercício inicial?')) return;
    cleanup();
    idle();
    editor.value = example;
    rememberDraft(draftId,'js',editor.value);
    results.replaceChildren();
    consoleView.textContent = '';
    summary.textContent = '';
  };
  function execute(code, record) {
    cleanup();
    run.disabled = true;
    stop.disabled = false;
    summary.textContent = 'Executando…';
    showResult();
    results.replaceChildren();
    consoleView.textContent = '';
    cleanup = runIsolated({ code, entry: target?.entry, cases: target?.cases ?? [] }, $('#runnerHost'), (message) => {
      if (message.kind === 'trace') consoleView.textContent += message.value + '\n';
      if (message.kind === 'case') {
        const li = document.createElement('li');
        li.textContent = (message.passed ? 'Passou · ' : 'Falhou · ') + message.title + ' · ' + message.value;
        results.append(li);
      }
      if (message.kind === 'done' || message.kind === 'error') {
        idle();
        if (message.kind === 'error') consoleView.textContent += message.value + '\n';
        const passed = message.kind === 'done' && message.passed === true;
        if (target && record) {
          state.practiceResults[target.id] = { ...state.practiceResults[target.id], passed, at: Date.now() };
          persist();
        }
        summary.textContent = message.kind === 'error' ? 'Execução encerrada com erro. Consulte o console.'
          : passed ? (target ? (record ? 'Todos os casos passaram.' : 'Exemplo resolvido: todos os casos passaram.') : 'Código executado. Verificações: ' + message.assertions + '.')
          : 'Algum caso falhou. Compare o esperado com o recebido.';
      }
    });
  }
  run.onclick = () => execute(editor.value,true);
  if (step) $('#labRunWorked').onclick = () => execute(step.solution,false);
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-bench]');
  if (button) navigate('workbench', button.dataset.bench);
});
