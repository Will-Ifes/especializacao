function moduleLessons(module) {
  if (module.ids) return module.ids.map((id) => byId[id]);
  return [...new Set([
    ...(module.pinned ?? []),
    ...lessons.filter(({ id }) => id.startsWith(module.prefix) && /^\d+$/.test(id.slice(module.prefix.length))).map(({ id }) => id),
  ])].map((id) => byId[id]);
}

function guidedSequence(id) {
  return ACADEMY_PRACTICE.paths.find((path) => path.id === id).modules.flatMap(moduleLessons);
}

function pathForLesson(lesson) {
  if (!lesson) return 'priority';
  return ACADEMY_PRACTICE.paths.find((path) => guidedSequence(path.id).includes(lesson))?.id;
}

function nextInPath(id) {
  const sequence = guidedSequence(id);
  const saved = byId[state.pathLast?.[id]];
  if (saved && sequence.includes(saved) && !state.done[saved.id]) return saved;
  return sequence.find((lesson) => !state.done[lesson.id]) ?? sequence.at(-1);
}

function rememberPathLesson(lesson) {
  const id = pathForLesson(lesson);
  if (id) state.pathLast[id] = lesson.id;
}

function restorePracticeState(raw, target) {
  for (const path of ACADEMY_PRACTICE.paths) {
    const saved = raw.pathLast?.[path.id] ?? (raw.pathLast == null ? raw.last : undefined);
    if (guidedSequence(path.id).some((lesson) => lesson.id === saved)) target.pathLast[path.id] = saved;
  }
  for (const entry of ACADEMY_LAB) {
    const saved = raw.practiceResults?.[entry.id];
    if (!saved || typeof saved !== 'object') continue;
    const result = {};
    if (entry.cases?.length && typeof saved.passed === 'boolean') result.passed = saved.passed;
    if (entry.manual && typeof saved.evidence === 'string') result.evidence = saved.evidence.trim().slice(0,4000);
    if (Number.isFinite(saved.at) && saved.at > 0) result.at = saved.at;
    target.practiceResults[entry.id] = result;
  }
  for (const id of ['free',...ACADEMY_LAB.map((entry) => entry.id),...ACADEMY_STUDIO.labs.map((entry) => 'studio-' + entry.id)]) {
    const saved = raw.benchDrafts?.[id];
    if (!saved || typeof saved !== 'object') continue;
    const draft = {};
    for (const name of ['js','html','css','evidence','input','prediction','panel','side']) {
      if (typeof saved[name] === 'string') draft[name] = saved[name].slice(0,['evidence','prediction'].includes(name) ? 4000 : 16000);
    }
    if (Object.keys(draft).length) target.benchDrafts[id] = draft;
  }
  for (const lab of ACADEMY_STUDIO.labs) {
    const at = raw.studioResults?.[lab.id];
    if (Number.isFinite(at) && at > 0) target.studioResults[lab.id] = at;
  }
  for (const card of transferCards()) {
    const saved = raw.transferReview?.[card.id];
    if (!saved || !Number.isFinite(saved.due) || saved.due < 0 ||
        !Number.isInteger(saved.streak) || saved.streak < 0 || saved.streak > 5 ||
        ![0,1,2].includes(saved.score)) continue;
    target.transferReview[card.id] = {
      due:saved.due, streak:saved.streak, score:saved.score,
      answer:typeof saved.answer === 'string' ? saved.answer.slice(0,4000) : '',
    };
  }
}

function sequenceForLesson(lesson) {
  const path = pathForLesson(lesson);
  return path ? guidedSequence(path) : lesson.requires ? tracks[lesson.track].ids.map((key) => byId[key]) : lessons;
}

function isCriticalLesson(id) {
  return ACADEMY_PRACTICE.paths.find((path) => path.id === 'priority')
    .modules.some((module) => module.critical && module.ids.includes(id));
}

function renderPath(id) {
  const path = ACADEMY_PRACTICE.paths.find((item) => item.id === id);
  const units = path.modules.map(moduleLessons);
  const curriculum = units.flat();
  const next = nextInPath(id);
  const done = curriculum.filter((lesson) => state.done[lesson.id]).length;
  const total = curriculum.length;
  const pending = curriculum.filter((lesson) => (state.done[lesson.id] || state.review[lesson.id]) && due(lesson)).length;
  $('#main').innerHTML = `<section class="study-hero">
    <h1>${esc(path.title)}</h1><p>${esc(path.description)}</p>
    <div class="row">
      <button class="primary" data-lesson="${esc(next.id)}">${done ? 'Próxima aula sugerida' : 'Começar percurso'}</button>
      <button data-page="${id}review">Revisões das aulas (${pending})</button>
      ${id === 'priority' ? '<button data-page="workbench">Abrir bancada de código</button><button data-page="transferreview">Revisar casos novos</button>' : ''}
      ${id === 'cloud' ? '<button data-page="cloudlabs">Praticar com os laboratórios</button>' : ''}
    </div>
    <p>Etapa ${curriculum.indexOf(next) + 1} de ${total} · ${esc(next.title)}</p><p>${done} de ${total} aulas marcadas como concluídas</p>
  </section><section class="study-section">
    <h2>Ordem de estudo e critérios de passagem</h2>
    <ol class="path-units">${path.modules.map((module, index) => {
      const courses = units[index];
      return `<li><details class="catalog-track" ${courses.includes(next) ? 'open' : ''}>
        <summary><strong>${esc(module.title)}</strong> ${module.critical ? '<span class="badge critical-mark">Crítico</span>' : ''} <small>${courses.length} aulas</small></summary>
        <p>${esc(module.exit)}</p>${id === 'priority' ? `<p>${esc(practiceStatus(courses[0].id))}</p>` : ''}<ul>${courses.map((lesson) => `
          <li><button data-lesson="${esc(lesson.id)}">${state.done[lesson.id] ? '✓ ' : ''}${esc(lesson.title)}</button></li>
        `).join('')}</ul>
      </details></li>`;
    }).join('')}</ol>
    <h2>Como demonstrar domínio</h2>
    <p>Antes de ler, escreva sua hipótese. Em seguida, execute o exemplo, mude uma condição e reproduza uma falha. Registre código, resultados e explicação no caderno. Volte para as revisões pendentes e defenda uma variação inédita após sete dias.</p>
    ${studyLinks([['exam15','Prova por área'],['interview','Prática por trilha'],['mastery15','Central de evidências']])}
  </section>`;
}

function renderPathReview(id) {
  const path = ACADEMY_PRACTICE.paths.find((item) => item.id === id);
  reviewPage(path.modules.flatMap(moduleLessons));
}

function renderCloudLabs() {
  $('#main').innerHTML = `<section class="study-hero"><h1>Laboratórios de Cloud Engineering</h1>
    <p>O modo de execução de cada atividade está junto ao roteiro. Os comandos dos exercícios locais acompanham o repositório e o artefato de laboratório.</p>
    <div class="row"><button data-page="cloudpath">Abrir a trilha</button><button data-lesson="V17REL08">Projeto final SaaS</button></div>
  </section><ol class="path-units">${ACADEMY_PRACTICE.labs.map(({ id, title, kind }) => `
    <li><button data-cloud-lab="${esc(id)}"><strong>${esc(title)}</strong><small>${esc(kind)}</small></button></li>
  `).join('')}</ol>`;
}

function renderCloudLab(lab) {
  $('#cloudLabDetail')?.remove();
  $('#main').insertAdjacentHTML('beforeend', `<section class="section" id="cloudLabDetail" tabindex="-1">
    <h2>${esc(lab.title)}</h2><p class="muted">${esc(lab.kind)}</p>
    <ol>${lab.steps.map((step) => `<li>${esc(step)}</li>`).join('')}</ol>
    <pre><code>${esc(lab.commands)}</code></pre>
    <p><strong>Evidência esperada</strong> ${esc(lab.evidence)}</p>
    <p><strong>Se falhar</strong> ${esc(lab.failure)}</p>
    <button data-lesson="${esc(lab.lesson)}">Abrir aula relacionada</button>
    <div id="cloudSimulator"></div>
  </section>`);
  const detail = $('#cloudLabDetail');
  if (lab.sim) mountCloudSimulator(lab.sim, $('#cloudSimulator'));
  detail.focus();
  detail.scrollIntoView({ block: 'start' });
}

function pathLessonDetails(lesson) {
  if (!lesson.version) return '';
  const lab = ACADEMY_PRACTICE.labs.find(({ id }) => id === lesson.practice);
  const furtherReading = (lesson.sources ?? []).map((url) => `<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(new URL(url).hostname)}</a></li>`).join('');
  return section('Versão, prática e defesa', `
    <p><strong>Recorte</strong> ${esc(lesson.version)}</p>
    <p><strong>Evidência para demonstrar</strong> ${esc(lesson.evidence)}</p>
    <ol>
      <li><strong>Explique</strong> ${esc(lesson.q)}</li>
      <li><strong>Diagnostique</strong> Reproduza uma falha deste exercício e identifique o primeiro sinal que localiza o problema.</li>
      <li><strong>Defenda</strong> Apresente duas alternativas, o requisito que determinou a escolha e um gatilho para mudá-la.</li>
    </ol>
    ${lab ? `<p><button data-cloud-lab="${esc(lab.id)}">Praticar: ${esc(lab.title)}</button></p><p class="muted">${esc(lab.kind)}</p>` : ''}
    ${furtherReading ? `<ul>${furtherReading}</ul>` : ''}`);
}

document.addEventListener('click', (event) => {
  const id = event.target.closest('[data-cloud-lab]')?.dataset.cloudLab;
  if (!id) return;
  const lab = ACADEMY_PRACTICE.labs.find((item) => item.id === id);
  if (!lab) return;
  navigate('cloudlabs',lab.id);
});
