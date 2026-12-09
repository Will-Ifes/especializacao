function studioFor(id) {
  return ACADEMY_STUDIO.labs.find((item) => item.id === id);
}

function studioPathFor(id) {
  return ACADEMY_STUDIO.paths.find((item) => item.id === id);
}

function studyMap() {
  $('#main').innerHTML = `<section class="study-hero">
    <h1>Mapa de estudos</h1>
    <p>Comece pelo percurso de Frontend. Quando estiver trabalhando em uma aplicação, siga a sequência de backend, dados, cloud, segurança e operação para levá-la à produção. Use os percursos de IA, mobile e liderança conforme o problema que estiver resolvendo.</p>
    <div class="row"><button data-page="prioritypath" class="primary">Percurso React e TypeScript</button>
    <button data-page="masterymap">Domínio por área</button><button data-page="studio">Laboratórios interativos</button><button data-page="transferreview">Revisões com casos novos</button><button data-page="applied">Casos reais de engenharia</button></div>
  </section><div class="school-grid studio-grid">${ACADEMY_STUDIO.paths.map((path) => {
    const ids = new Set(path.steps.flatMap(([, lessons]) => lessons));
    const done = [...ids].filter((id) => state.done[id]).length;
    return `<a class="studio-card" href="${routeHash({page:'studyplan', id:path.id})}">
      <strong>${esc(path.title)}</strong><span>${esc(path.goal)}</span>
      <small>${done} de ${ids.size} leituras concluídas</small></a>`;
  }).join('')}</div>`;
}

function renderStudyPlan(id) {
  const path = studioPathFor(id);
  if (!path) { studyMap(); return; }
  const ids = path.steps.flatMap(([, lessons]) => lessons);
  const next = ids.find((lesson) => !state.done[lesson]) ?? ids.at(-1);
  $('#main').innerHTML = `<section class="study-hero"><h1>${esc(path.title)}</h1><p>${esc(path.goal)}</p>
    <div class="row"><button data-lesson="${next}" class="primary">Abrir próxima leitura</button>
    <button data-page="studyplan">Voltar ao mapa</button>
    ${(path.existing ?? []).map(([page,label]) => `<button data-page="${page}">${esc(label)}</button>`).join('')}</div>
    <p>${esc(byId[next].title)}</p>
  </section><ol class="path-units">${path.steps.map(([title, lessons, evidence]) => `
    <li class="section"><h2>${esc(title)}</h2>
      <p><strong>Mostre que aprendeu</strong> ${esc(evidence)}</p>
      <ol>${lessons.map((lesson) => `<li><button data-lesson="${lesson}">${esc(byId[lesson].title)}</button>
        <small>${state.done[lesson] ? 'Leitura concluída' : 'Leitura pendente'}
        ${path.prerequisites.includes(lesson) ? ' · Base para a etapa' : ''}</small>
        ${studioFor(lesson) ? `<a href="#/studio/${lesson}">Praticar</a> <small>${state.studioResults[lesson] ? 'Testes registrados' : 'Testes pendentes'}</small>` : ''}</li>`).join('')}</ol>
    </li>`).join('')}</ol>`;
}

function studioLessonSection(lesson) {
  const lab = studioFor(lesson.id);
  const routes = ACADEMY_STUDIO.paths.flatMap((path) => {
    const ids = path.steps.flatMap(([, lessons]) => lessons);
    const position = ids.indexOf(lesson.id);
    return position < 0 ? [] : [{path,next:ids[position+1]}];
  });
  const labLink = lab ? section('Laboratório interativo', `<p>${esc(lab.context)}</p>
    <a href="#/studio/${lesson.id}">${esc(lab.title)}</a>`) : '';
  if (!routes.length) return labLink;
  return labLink + section('Continue pelo mapa de estudos', `<ul>${routes.map(({path,next}) => `<li>
    <a href="#/studyplan/${path.id}">${esc(path.title)}</a>
    ${next ? `<button data-lesson="${next}">Próxima no mapa: ${esc(byId[next].title)}</button>` : '<small>Última leitura no mapa.</small>'}
    </li>`).join('')}</ul>`);
}

function renderStudio(id) {
  const item = studioFor(id);
  if (item) { mountStudio(item); return; }
  $('#main').innerHTML = `<section class="study-hero"><h1>Laboratórios interativos</h1>
    <p>Edite código e dados, execute a simulação, leia o rastreamento e compare os resultados. Os laboratórios deste painel usam dados fictícios e rodam offline.</p>
    <div class="row"><button data-page="studyplan">Mapa de estudos</button><button data-page="workbench">Bancada livre de código</button>
    <button data-page="cloudlabs">Laboratórios Cloud</button></div></section>
    <div class="school-grid studio-grid">${ACADEMY_STUDIO.labs.map((lab) =>
      `<a class="studio-card" href="#/studio/${lab.id}"><strong>${esc(lab.title)}</strong>
      <span>${esc(lab.mode)}</span><small>${state.studioResults[lab.id] ? 'Testes registrados' : 'Testes pendentes'}</small></a>`).join('')}</div>`;
}

function mountStudio(item) {
  const draftId = 'studio-' + item.id;
  $('#main').innerHTML = `<section class="study-hero"><h1>${esc(item.title)}</h1>
    <p>${esc(item.context)}</p><p class="muted">Simulação offline · ${esc(item.mode)}</p>
    <div class="row"><button data-lesson="${item.id}">Abrir aula</button>
    <button data-page="studio">Ver laboratórios</button><button data-page="studyplan">Mapa de estudos</button></div>
    <p id="draftStatus" role="status">${state.benchDrafts[draftId] ? 'Rascunho restaurado.' : 'O rascunho é salvo enquanto você edita.'}</p>
  </section>
  <section class="section"><h2>Preveja e investigue</h2>
    <p>${esc(item.mechanism)}</p>
    <p>Antes de executar, escreva qual saída você espera e qual parte do código pode mudar esse resultado.</p>
    <label for="studioPrediction">Sua previsão</label>
    <textarea id="studioPrediction" rows="2" maxlength="4000"></textarea>
    <details><summary>Roteiro e pistas</summary>
      <ol>${item.steps.map((step) => `<li>${esc(step)}</li>`).join('')}</ol>
      <p><strong>Se o resultado for inesperado</strong> ${esc(item.debug)}</p>
    </details>
  </section>
  <section class="section" id="studioWorkspace"><h2>Editar, executar e comparar</h2>
    <div id="studioControls" class="workshop-console">
      <div class="row"><button id="studioRun" class="primary">Executar e ver resultado</button><button id="studioCompare">Comparar com referência</button>
      <button id="studioTest">Rodar todos os testes</button><button id="studioStop" disabled>Interromper</button></div>
    </div>
    <div id="studioCodePane">
    <label for="studioCase">Carregar dados de um cenário</label>
    <select id="studioCase"><option value="">Escolha um cenário</option>
      ${item.cases.map((entry,index) => `<option value="${index}">${esc(entry.title)}</option>`).join('')}</select>
    <div class="bench-editors">
      <label>Código ${item.language === 'ts' ? 'TypeScript' : 'JavaScript'}<textarea id="studioCode" rows="12" maxlength="16000" spellcheck="false"></textarea></label>
      <label>Entrada JSON<textarea id="studioInput" rows="12" maxlength="16000" spellcheck="false"></textarea></label>
    </div>
    </div>
    <div id="studioOutputPane">
    <div id="studioDiagnostics"></div><p id="studioStatus" role="status">${state.studioResults[item.id] ? 'Você já registrou uma passagem por todos os testes.' : ''}</p>
    <ol id="studioCases"></ol><div id="studioCompareSide" class="row" role="group" aria-label="Versão do resultado" hidden>
      <button data-output="mine">Minha saída</button><button data-output="reference">Referência</button>
    </div><div id="studioOutputs" class="bench-editors"></div></div><div id="studioRunner"></div>
    <details><summary>Ler a solução de referência</summary><pre><code>${esc(item.solution)}</code></pre></details>
  </section>
  <section class="section"><h2>Aplique em outro contexto</h2>
    <p>${esc(item.challenge)}</p><button data-transfer="${item.review.id}">Responder ao caso de revisão</button>
    <h3>Limite da simulação</h3><p>${esc(item.limit)}</p>
    <p><strong>Versão ou recorte</strong> ${esc(item.version)}</p>
    <a href="${esc(item.source)}" target="_blank" rel="noopener noreferrer">Documentação de referência</a>
    ${appliedCaseSection(byId[item.id])}
  </section>`;

  const code = $('#studioCode');
  const input = $('#studioInput');
  const status = $('#studioStatus');
  const diagnostics = $('#studioDiagnostics');
  const caseList = $('#studioCases');
  const output = $('#studioOutputs');
  const buttons = [$('#studioRun'), $('#studioCompare'), $('#studioTest')];
  const stop = $('#studioStop');
  let cleanup = () => {};
  const unmounts = [];

  bindDraft(draftId,'js',code,item.starter);
  bindDraft(draftId,'input',input,JSON.stringify(item.cases[0].call[0],null,2));
  bindDraft(draftId,'prediction',$('#studioPrediction'),'');
  $('#studioCase').onchange = (event) => {
    if (!event.target.value) return;
    input.value = JSON.stringify(item.cases[Number(event.target.value)].call[0],null,2);
    rememberDraft(draftId,'input',input.value);
  };

  function busy(active) {
    buttons.forEach((button) => { button.disabled = active; });
    stop.disabled = !active;
  }

  function halt() { cleanup(); busy(false); }
  const unmountPreviews = () => { for (const unmount of unmounts.splice(0)) unmount(); };
  stopLab = () => { halt(); unmountPreviews(); flushDrafts(); };
  stop.onclick = () => { halt(); status.textContent = 'Execução interrompida.'; };
  const choice = $('#studioCompareSide');
  const workspace = $('#studioWorkspace');
  let compareSide = readDraft(draftId,'side','mine');
  if (!['mine','reference'].includes(compareSide)) compareSide = 'mine';
  function setOutputMode(mobile, panel) {
    workspace.dataset.mode = mobile ? panel : 'desktop';
    const comparing = output.children.length === 2;
    choice.hidden = !(mobile && comparing);
    for (const button of choice.querySelectorAll('button')) {
      button.setAttribute('aria-pressed',String(button.dataset.output === compareSide));
    }
    for (const section of output.children) {
      section.hidden = mobile && comparing && section.dataset.output !== compareSide;
    }
  }
  const mobile = mobileWorkshop(draftId,[[$('#studioCodePane'),['code']],[$('#studioOutputPane'),['preview','result']]],setOutputMode);
  $('#studioControls').prepend(mobile.nav);
  choice.onclick = (event) => {
    const control = event.target.closest('button[data-output]');
    if (!control) return;
    compareSide = control.dataset.output;
    rememberDraft(draftId,'side',compareSide);
    mobile.refresh();
  };

  function start() {
    busy(true);
    status.textContent = 'Executando…';
    unmountPreviews();
    diagnostics.replaceChildren();
    output.replaceChildren();
    caseList.replaceChildren();
    mobile.show('result');
    mobile.refresh();
  }

  function createOutput(title) {
    const panel = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent = title;
    const preview = document.createElement('dl');
    const details = document.createElement('details');
    details.open = true;
    const summary = document.createElement('summary');
    summary.textContent = 'Console e linha do tempo';
    const consoleView = document.createElement('pre');
    details.append(summary,consoleView);
    panel.append(heading,preview,details);
    panel.dataset.output = output.children.length ? 'reference' : 'mine';
    output.append(panel);
    mobile.refresh();
    return {panel,preview,consoleView};
  }

  function showResult(panel, value) {
    let decoded;
    try { decoded = JSON.parse(value); } catch { decoded = value; }
    if (item.id === 'V18API01' && decoded && typeof decoded === 'object' && Array.isArray(decoded.itens)) {
      const host = document.createElement('div');
      host.className = 'studio-preview-host';
      panel.panel.classList.add('has-visual-preview');
      panel.preview.after(host);
      unmounts.push(AcademyStudioReact.mountOrderResult(host,decoded));
    }
    const fields = decoded && typeof decoded === 'object' && !Array.isArray(decoded)
      ? Object.entries(decoded) : [['resultado', decoded]];
    for (const [key, val] of fields) {
      const label = document.createElement('dt');
      label.textContent = key;
      const data = document.createElement('dd');
      data.textContent = typeof val === 'string' ? val : JSON.stringify(val);
      panel.preview.append(label,data);
    }
  }

  function execute(source, request, title, done) {
    const panel = createOutput(title);
    let observed;
    cleanup = runIsolated({ code:source, entry:'resolve', ...request }, $('#studioRunner'), (message) => {
      if (message.kind === 'inspect') {
        observed = message.value;
        showResult(panel,observed);
      }
      if (message.kind === 'trace' || message.kind === 'error') panel.consoleView.textContent += message.value + '\n';
      if (message.kind === 'case') {
        const li = document.createElement('li');
        li.textContent = `${message.passed ? 'Passou' : 'Falhou'} · ${message.title} · ${message.value}`;
        caseList.append(li);
      }
      if (message.kind === 'done' || message.kind === 'error') done(message,observed);
    });
  }

  function run(source, request, title, done) {
    if (item.language !== 'ts') { execute(source,request,title,done); return; }
    status.textContent = 'Compilando TypeScript em modo estrito…';
    cleanup = checkTypeScript(source,(compiled) => {
      if (compiled.error || compiled.diagnostics.length) {
        const list = document.createElement('ul');
        list.setAttribute('aria-label','Diagnósticos de TypeScript');
        const hints = {
          18046:'Valide a estrutura de um valor unknown antes de acessar seus campos.',
          2322:'Confira de onde o valor veio e qual tipo a declaração exige.',
          2339:'Verifique se o tipo foi refinado para uma variante que contém essa propriedade.',
        };
        const errors = compiled.error ? [compiled.error] : compiled.diagnostics.map((entry) =>
          `Linha ${entry.line}, coluna ${entry.column} · TS${entry.code} · ${entry.text} ${hints[entry.code] ?? ''}`.trim());
        for (const error of errors) {
          const row = document.createElement('li');
          row.textContent = error;
          list.append(row);
        }
        diagnostics.append(list);
        done({kind:'error'});
      } else {
        status.textContent = 'Tipos verificados. Executando os dados da atividade…';
        execute(compiled.js,request,title,done);
      }
    });
  }

  function describeComparison(actual, expected) {
    let fields = [];
    try {
      const current = JSON.parse(actual);
      const reference = JSON.parse(expected);
      if (current && reference && typeof current === 'object' && typeof reference === 'object') {
        const names = new Set([...Object.keys(current),...Object.keys(reference)]);
        fields = [...names].filter((key) => JSON.stringify(current[key]) !== JSON.stringify(reference[key]));
      }
    } catch { /* The original values are shown in the two panels. */ }
    if (fields.length) return 'Compare os campos e os eventos dos dois resultados. Campos diferentes: ' + fields.join(', ') + '.';
    if (actual === expected) return 'Compare os campos e os eventos dos dois resultados. A saída coincide neste cenário.';
    return 'Compare os campos e os eventos dos dois resultados. A saída diverge neste cenário.';
  }

  function simulate(compare) {
    let value;
    try { value = JSON.parse(input.value); }
    catch (error) { status.textContent = 'Corrija o JSON da entrada. ' + error.message; input.focus(); return; }
    const request = { inspect:[value], cases:[] };
    start();
    run(code.value,request,'Seu resultado',(first,studentOutput) => {
      const finish = (second,referenceOutput) => {
        busy(false);
        status.textContent = first.kind === 'error' || second?.kind === 'error' ? 'Uma execução terminou com erro. Confira os diagnósticos ou o console.'
          : compare ? describeComparison(studentOutput,referenceOutput) : 'Confira a saída e compare com sua previsão.';
      };
      if (compare) run(item.solution,request,'Resultado de referência',finish);
      else finish();
    });
  }

  buttons[0].onclick = () => simulate(false);
  buttons[1].onclick = () => simulate(true);
  buttons[2].onclick = () => {
    start();
    run(code.value,{cases:item.cases},'Testes do seu código',(result) => {
      busy(false);
      if (result.kind === 'done' && result.passed) {
        state.studioResults[item.id] = Date.now();
        persist();
        status.textContent = 'Todos os testes passaram. Continue com o desafio de aplicação.';
      } else {
        delete state.studioResults[item.id];
        persist();
        status.textContent = 'Revise o esperado e o recebido ou confira os diagnósticos e o console.';
      }
    });
  };
}
