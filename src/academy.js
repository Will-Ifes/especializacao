const normalizeSearch = (value) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const searchAliases = {
  acessibilidade: 'a11y wcag', observabilidade: 'telemetria opentelemetry tracing',
  typescript: 'ts tipagem', aws: 'amazon', gcp: 'google cloud',
  escalabilidade: 'autoscaling scale escala', seguranca: 'security identidade',
  ia: 'llm ai inteligencia artificial', mcp: 'model context protocol',
};
let searchIndex;

function matchingLessons() {
  const query = normalizeSearch($('#search').value.trim());
  const terms = query.split(/\s+/).filter(Boolean);
  const school = $('#schoolFilter').value;
  const level = $('#levelFilter').value;
  if (terms.length && !searchIndex) {
    searchIndex = new Map(lessons.map((lesson) => {
      const track = tracks[lesson.track];
      const fields = [lesson.id, lesson.title, track.title, track.school, lesson.intro,
        lesson.q, lesson.pitfalls, lesson.exercise, lesson.a, lesson.code, lesson.deep];
      const text = normalizeSearch(fields.join(' '));
      const aliases = Object.entries(searchAliases).filter(([key]) => text.includes(key));
      return [lesson.id, text + ' ' + aliases.map(([, value]) => value).join(' ')];
    }));
  }
  return new Set(lessons.filter((lesson) =>
    (school === 'all' || tracks[lesson.track].school === school) &&
    (level === 'all' || lesson.level === level) &&
    terms.every((term) => searchIndex.get(lesson.id).includes(term))
  ).map((lesson) => lesson.id));
}

function renderStudyHome() {
  const next = nextInPath('priority');
  const hasPriorityProgress = state.pathLast?.priority || guidedSequence('priority').some((lesson) => state.done[lesson.id]);
  const step = guidedSequence('priority').indexOf(next) + 1;
  const ready = availableTransfers().length;
  const workspace = state.activePractice;
  const resumePractice = workspace?.id === next.id && !state.done[next.id];
  const nextSkill = ACADEMY_COMPETENCIES.find((item) => state.assessment[item.id]?.review?.decision !== 'approved');
  $('#main').innerHTML = `
    <section class="study-hero">
      <div class="eyebrow">Software Engineering Academy</div>
      <h1>Engenharia de software<br>do código à produção</h1>
      <p>Comece com JavaScript, TypeScript, React e Angular. Avance em frontend, backend, dados, infraestrutura e nas demais áreas até a entrega em produção.</p>
      <div class="row">
        ${resumePractice ? `<a class="academy-action" href="#/${workspace.page}/${esc(next.id)}">Continuar laboratório</a>` :
          `<button class="primary" data-lesson="${esc(next.id)}" data-resume>${hasPriorityProgress ? 'Continuar percurso prioritário' : 'Começar a estudar'}</button>`}
        <button data-page="shortstudy">Sessão curta</button>
        <button data-page="transferreview">Revisões disponíveis (${ready})</button>
        <button data-page="prioritypath">Ver percurso prioritário</button>
      </div>
      <p class="study-next">Etapa ${step} de ${guidedSequence('priority').length} · ${esc(next.title)}</p>
      ${nextSkill ? `<p>Próxima competência: <a href="#/expertise/${nextSkill.id}">${esc(nextSkill.title)}</a> · ${esc(competencyStatus(nextSkill))}</p>` : ''}

    </section>
    <section class="study-section" aria-labelledby="whole-formation">
      <h2 id="whole-formation">Formação completa</h2>
      <div class="row"><button data-page="studyplan">Mapa de estudos</button><button data-page="masterymap">Domínio por área</button><button data-page="curriculumcheck">Fontes e versões</button>
      <button data-page="studio">Laboratórios interativos</button><button data-page="applied">Casos reais de engenharia</button><button data-page="expertise">Evidências de especialidade</button></div>
    </section>
    <section class="study-section" aria-labelledby="schools-heading">
      <h2 id="schools-heading">Escolas</h2>
      <div class="school-grid">${[...new Set(tracks.map(({ school }) => school))].map((school) => {
        const total = tracks.filter((track) => track.school === school).reduce((n, track) => n + track.ids.length, 0);
        return `<button data-catalog-school="${esc(school)}"><strong>${esc(school)}</strong><small>${total} aulas</small></button>`;
      }).join('')}</div>
    </section>
    <section class="study-section" aria-labelledby="paths-heading">
      <h2 id="paths-heading">Percursos guiados</h2>
      <p class="muted">Escolha um objetivo e siga uma sequência de atividades.</p>
      <div class="row"><button class="primary" data-page="frontendpath">Especialização Frontend</button>
        <button data-page="cloudpath">Especialização Cloud Engineering</button>
        <button data-page="diagnostic">Encontrar meu ponto de partida</button></div>
      <div class="school-grid">
        ${[
          ['Contratos de API em TypeScript', 'Valide dados na entrada e modele estados de tela.', 'V16TS01'],
          ['MCP do zero', 'Acompanhe a sessão e execute uma ferramenta local.', 'V16MCP01'],
          ['Cloud e capacidade', 'Investigue o caminho da requisição e dimensione a API.', 'V16CLD01'],
          ['Angular em produção', 'Preserve deltas e pratique observabilidade com análise de incidentes.', 'V16NG01'],
          ['Scrum e entrega', 'Renegocie escopo com evidência de qualidade.', 'V16AG01']
        ].map(([title, description, id]) => `<button data-lesson="${id}"><strong>${title}</strong><small>${description}</small></button>`).join('')}
      </div>
    </section>
    <section class="study-section">
      <h2>Prática e avaliação</h2>
      ${studyLinks([['labs','Laboratórios'],['interview','Prática técnica'],['exam15','Prova técnica'],
        ['defense15','Revisão de decisões'],['glossary','Glossário'],['workbench','Bancada de código'],['cloudlabs','Laboratórios Cloud'],['mastery15','Evidências de domínio'],['curriculum15','Currículo e projetos']])}
    </section>`;
  const continueButton = $('[data-resume]');
  if (continueButton) continueButton.onclick = (event) => {
    event.stopPropagation();
    resumeLesson(next.id);
  };
}

function studyLinks(links) {
  return `<div class="row">${links.map(([page, label]) => `<button data-page="${page}">${label}</button>`).join('')}</div>`;
}

function renderCatalog() {
  $('#main').innerHTML = `
    <section class="study-hero"><h1>Explorar trilhas</h1><p>Escolha a escola e refine a lista pelo assunto ou pelo nível da aula.</p></section>
    <div class="study-section">
      <div class="row" aria-label="Filtros do catálogo">
        <label>Escola <select id="catalogSchool">${$('#schoolFilter').innerHTML}</select></label>
        <label>Nível <select id="catalogLevel">${$('#levelFilter').innerHTML}</select></label>
        <label>Buscar <input type="search" id="catalogSearch" placeholder="Ex.: MCP, DNS, tipagem"></label>
      </div>
      <p id="catalogStatus" class="muted" role="status"></p>
      <div id="catalogResults" class="catalog-results"></div>
    </div>
    <section class="study-section"><h2>Especializações e referências</h2>
    ${studyLinks([['reactmastery','React'],['angularmastery','Angular e RxJS'],['nextmastery','Next.js'],
      ['performancemastery','Performance'],['devtoolsmastery','DevTools'],['backendmastery','Backend'],
      ['foundationsmastery','Fundamentos'],['frontendpath','Especialização Frontend'],['cloudpath','Especialização Cloud'],['careermastery','Matriz profissional'],['saasmastery','Série SaaS'],
      ['coverage','Matriz de cobertura'],['glossary','Glossário técnico'],['resources','Referências e backup']])}</section>`;
  for (const [catalogId, sidebarId] of [['catalogSearch','search'], ['catalogSchool','schoolFilter'], ['catalogLevel','levelFilter']]) {
    $(`#${catalogId}`).value = $(`#${sidebarId}`).value;
    $(`#${catalogId}`).addEventListener(catalogId === 'catalogSearch' ? 'input' : 'change', () => {
      $(`#${sidebarId}`).value = $(`#${catalogId}`).value;
      side();
    });
  }
}

function updateCatalog(ids) {
  const result = $('#catalogResults');
  if (!result) return;
  $('#catalogStatus').textContent = ids.size ? `${ids.size} aulas encontradas` : 'Nenhuma aula encontrada. Experimente outro termo ou ajuste os filtros.';
  const grouped = tracks.map((track) => {
    const matches = track.ids.filter((id) => ids.has(id));
    if (!matches.length) return '';
    return `<details class="catalog-track" ${$('#search').value.trim() ? 'open' : ''}>
      <summary><strong>${esc(track.title)}</strong> <small>${matches.length} aulas</small></summary>
      <p>${esc(track.desc)}</p>
      <ul>${matches.map((id) => `<li><button data-lesson="${esc(id)}">${esc(byId[id].title)}</button></li>`).join('')}</ul>
    </details>`;
  });
  result.innerHTML = grouped.join('');
}

function activePractice(lesson) {
  if (lesson.onboarding) return '';
  if (!lesson.requires) return '';
  return section('Pratique antes de consultar', `
    ${lesson.requires.length ? `<details><summary>Revisão opcional dos fundamentos</summary>
    <div class="row">${lesson.requires.map((id) => `<button data-lesson="${esc(id)}">${esc(byId[id].title)}</button>`).join('')}</div></details>` : ''}
    <fieldset class="recall-box">
      <legend>Recuperação ativa</legend>
      <p>${esc(lesson.q)}</p>
      <label for="firstRecall">Sua hipótese</label>
      <textarea id="firstRecall" rows="3"></textarea>
      <div class="row">
        <button id="compareRecall">Comparar resposta</button>
        <button id="skipRecall">Consultar sem responder</button>
      </div>
      <p id="recallStatus" role="status"></p>
    </fieldset>
    <p><strong>Previsão prática</strong> ${esc(lesson.hypothesis)}</p>
    <details><summary>Mostrar uma dica</summary><p>${esc(lesson.hint)}</p></details>`);
}

function completeLessonLayout(lesson) {
  const article = $('.lessonbody');
  addLessonTerms(lesson, article);
  if (isCriticalLesson(lesson.id)) {
    const mark = document.createElement('span');
    mark.className = 'badge critical-mark';
    mark.textContent = 'Crítico no percurso prioritário';
    article.querySelector('.lessonhead h1').before(mark);
  }
  const toolbar = document.createElement('div');
  toolbar.className = 'lesson-tools row';
  toolbar.innerHTML = '<button id="readingMode" aria-pressed="false">Modo leitura</button>';
  toolbar.append(lessonPermalink(lesson.id));
  toolbar.insertAdjacentHTML('beforeend',shortLessonSection(lesson));
  article.prepend(toolbar);
  const contents = document.createElement('details');
  contents.className = 'lesson-index';
  contents.innerHTML = '<summary>Nesta aula</summary>';
  const list = document.createElement('ul');
  const headings = article.querySelectorAll(':scope > section h2');
  for (const [index, heading] of [...headings].entries()) {
    heading.id ||= `lesson-section-${index}`;
    heading.tabIndex = -1;
    const link = document.createElement('a');
    link.href = `#${heading.id}`;
    link.textContent = heading.textContent;
    const item = document.createElement('li');
    item.append(link);
    list.append(item);
    link.addEventListener('click', (event) => {
      event.preventDefault();
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    });
  }
  contents.append(list);
  toolbar.after(contents);
  bindLessonSession(lesson,article,headings,contents);
  $('#readingMode').onclick = (event) => {
    const focused = document.body.classList.toggle('reading-focus');
    event.currentTarget.setAttribute('aria-pressed', String(focused));
    event.currentTarget.textContent = focused ? 'Sair do modo leitura' : 'Modo leitura';
  };
  if (lesson.requires && !lesson.onboarding) {
    const reveal = () => { $('#recallStatus').textContent = lesson.a; };
    $('#compareRecall').onclick = () => {
      if ($('#firstRecall').value.trim()) return reveal();
      $('#recallStatus').textContent = 'Escreva uma hipótese ou escolha consultar sem responder.';
      $('#firstRecall').focus();
    };
    $('#skipRecall').onclick = reveal;
  }
}

document.addEventListener('click', (event) => {
  const school = event.target.closest('[data-catalog-school]')?.dataset.catalogSchool;
  if (!school) return;
  $('#schoolFilter').value = school;
  $('#search').value = '';
  $('#levelFilter').value = 'all';
  navigate('catalog');
});

function renderDiagnostic() {
  const paths = [
    ['TypeScript', 'V16TS01', 'V16TS02'],
    ['MCP', 'V16MCP01', 'V16MCP02'],
    ['Cloud', 'V16CLD02', 'V16CLD03'],
    ['Angular', 'V16NG01', 'V16NG02'],
    ['Scrum', 'V16AG01', 'TL05'],
  ];
  $('#main').innerHTML = `
    <section class="study-hero">
      <h1>Encontre seu ponto de partida</h1>
      <p>Responda a uma pergunta do percurso escolhido e use o retorno para decidir por onde começar.</p>
    </section>
    <section class="study-section">
      <label for="diagnosticPath">Percurso</label>
      <select id="diagnosticPath">${paths.map(([label], index) => `<option value="${index}">${label}</option>`).join('')}</select>
      <form id="diagnosticForm"></form>
    </section>`;
  const form = $('#diagnosticForm');
  function renderQuestion() {
    const [, start, followUp] = paths[Number($('#diagnosticPath').value)];
    const [, question, options, correct, explanation] = quizzes.find(([id]) => id === start);
    const order = shuffle(options.map((option, index) => ({ option, index })));
    form.innerHTML = `<fieldset class="recall-box"><legend>${esc(question)}</legend>
      ${order.map(({ option, index }) => `<label class="diagnostic-option"><input type="radio" name="choice" value="${index}" required> <span>${esc(option)}</span></label>`).join('')}
      </fieldset>
      <div class="row"><button class="primary" type="submit">Conferir</button>
      <button type="button" data-lesson="${start}">Ir direto à aula</button></div>
      <div id="diagnosticResult" role="status"></div>`;
    form.onsubmit = (event) => {
      event.preventDefault();
      const choice = Number(new FormData(form).get('choice'));
      const suggested = choice === correct ? followUp : start;
      $('#diagnosticResult').innerHTML = `<p>${choice === correct ? 'Resposta correta.' : 'Revise este ponto.'} ${esc(explanation)}</p>
        <p>Próxima aula sugerida <button type="button" data-lesson="${suggested}">${esc(byId[suggested].title)}</button></p>`;
    };
  }
  $('#diagnosticPath').addEventListener('change', renderQuestion);
  renderQuestion();
}
