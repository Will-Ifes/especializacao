function shortQuestion(lesson) {
  const verified = ACADEMY_V24.reviews[lesson.id];
  if (verified) return verified;
  const objective = quizzes.find(([id]) => id === lesson.id);
  if (!objective) return {question:lesson.q,feedback:lesson.a};
  const [,question,choices,answer,feedback] = objective;
  return {question,choices,answer,feedback};
}

function shortOrder() {
  return [...new Set([...ACADEMY_V24.focus,...guidedSequence('priority').map(({id}) => id),
    ...ACADEMY_STUDIO.paths.flatMap((path) => path.steps.flatMap(([,ids]) => ids)),...lessons.map(({id}) => id)])];
}

function nextShortLesson() {
  const order = shortOrder();
  const active = state.shortStudyActive;
  if (active && !state.shortStudy[active]?.finished) return active;
  return order.find((id) => state.shortStudy[id]?.finished && due(byId[id]))
    ?? order.find((id) => !state.shortStudy[id]?.finished) ?? order[0];
}

function restoreShortStudy(raw,target) {
  if (Object.hasOwn(byId,raw.shortStudyActive)) target.shortStudyActive = raw.shortStudyActive;
  for (const lesson of lessons) {
    const saved = raw.shortStudy?.[lesson.id];
    if (!saved || typeof saved !== 'object' || ![0,1,2,3].includes(saved.step)) continue;
    const choice = Number.isInteger(saved.choice) && saved.choice >= 0 && saved.choice < 100
      ? saved.choice : null;
    const response = typeof saved.response === 'string' ? saved.response.slice(0,2000) : '';
    const step = saved.step >= 2 && choice === null && !response.trim() ? 1 : saved.step;
    target.shortStudy[lesson.id] = {step,choice,response,finished:step === 3 && saved.finished === true};
  }
}

function renderShortStudy(id) {
  const key = id ?? nextShortLesson();
  const lesson = byId[key];
  const item = shortQuestion(lesson);
  const order = shortOrder();
  const progress = state.shortStudy[key] ??= {step:0,choice:null,response:'',finished:false};
  if (progress.step >= 2 && (item.choices ? progress.choice === null || progress.choice >= item.choices.length : !progress.response.trim())) {
    Object.assign(progress,{step:1,choice:null,finished:false});
  }
  state.shortStudyActive = key;
  persist();
  let cancel = () => {};
  stopLab = () => cancel();
  function show(focus = true) {
    const steps = ['Entenda','Preveja','Confira','Revise'];
    $('#main').innerHTML = `<section class="study-hero"><h1>Sessão curta</h1>
      <p>${esc(lesson.title)}</p><p><strong>${progress.step+1} de 4 · ${steps[progress.step]}</strong></p>
      <div class="row"><button data-lesson="${key}">Abrir aula completa</button><button data-page="studyplan">Mapa de estudos</button></div>
    </section><section class="section short-step" aria-labelledby="short-step">
    <h2 id="short-step" tabindex="-1">${steps[progress.step]}</h2>
    ${stepMarkup(lesson,item,progress)}
    <p id="shortStatus" role="status"></p>
    </section>`;
    if (focus) $('#short-step').focus();
    const move = (step) => { cancel(); progress.step = step; persist(); show(); };
    if (progress.step === 0) $('#shortNext').onclick = () => move(1);
    if (progress.step === 1) {
      const field = $('#shortResponse');
      if (field) field.oninput = () => { progress.response = field.value; persist(); };
      $('#shortPrediction').onsubmit = (event) => {
        event.preventDefault();
        const answer = new FormData(event.currentTarget).get('shortChoice');
        if (item.choices ? answer === null : !progress.response.trim()) {
          $('#shortStatus').textContent = 'Registre sua previsão antes de comparar.';
          return;
        }
        if (item.choices) progress.choice = Number(answer);
        move(2);
      };
    }
    if (progress.step === 2) {
      $('#shortNext').onclick = () => move(3);
      const run = $('#shortRun');
      if (run) run.onclick = () => {
        const result = $('#shortStatus');
        run.disabled = true;
        result.textContent = 'Executando…';
        cancel = runIsolated({code:item.code,entry:'exemplo',cases:[{
          title:'Ordem dos callbacks',call:[],expected:item.expected
        }]},$('#shortRunner'),(message) => {
          if (message.kind === 'trace') result.textContent = message.value;
          if (message.kind === 'error') result.textContent = message.value;
          if (message.kind === 'done' || message.kind === 'error') run.disabled = false;
        });
      };
    }
    const options = $('#shortFinish');
    if (options) options.onclick = (event) => {
      const button = event.target.closest('button[data-short-grade]');
      if (!button) return;
      const grade = item.choices ? Number(progress.choice === item.answer) * 2 : Number(button.dataset.shortGrade);
      rate(key,grade);
      progress.finished = true;
      persist();
      show();
    };
    const restart = $('#shortRestart');
    if (restart) restart.onclick = () => {
      Object.assign(progress,{step:0,choice:null,response:'',finished:false});
      persist();
      show();
    };
  }
  function stepMarkup(lesson,item,progress) {
    if (progress.step === 0) return `<p><strong>Objetivo</strong> ${esc(item.objective ?? lesson.title)}</p>
      <p>${esc(item.concept ?? lesson.intro.split(/\n\s*\n/)[0])}</p><button id="shortNext" class="primary">Fazer previsão</button>`;
    if (progress.step === 1) return `<form id="shortPrediction">
      ${item.choices ? `<fieldset><legend>${esc(item.question)}</legend>
        ${item.choices.map((choice,i) => `<label class="short-choice"><input type="radio" name="shortChoice" value="${i}" ${progress.choice===i?'checked':''}> <span>${esc(choice)}</span></label>`).join('')}</fieldset>`
      : `<label for="shortResponse">${esc(item.question)}</label><textarea id="shortResponse" maxlength="2000" rows="4">${esc(progress.response)}</textarea>`}
      <button class="primary" type="submit">Conferir resposta</button></form>`;
    if (progress.step === 2) return `${item.choices ? `<p><strong>${progress.choice===item.answer?'Previsão correta':'Revise sua previsão'}</strong></p>
      <p>${esc(item.choices[item.answer])}</p>` : `<p><strong>Sua previsão</strong> ${esc(progress.response)}</p>`}
      <p>${esc(item.feedback)}</p>
      ${item.code ? `<details><summary>Ver o código</summary><pre><code>${esc(item.code)}</code></pre></details>
      <button id="shortRun">Executar exemplo</button><div id="shortRunner"></div>` : ''}
      <div class="row"><button id="shortNext" class="primary">Planejar revisão</button>
      ${studioFor(key) ? `<a href="#/studio/${key}">Testar outra entrada na bancada</a>` : ''}</div>`;
    if (progress.finished) return `<p><strong>Sessão concluída.</strong> ${state.review[key] ? 'Revisão agendada para ' +
      esc(new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'}).format(state.review[key].due)) + '.' : ''}</p>
      <div class="row"><button id="shortRestart">${due(lesson)?'Revisar esta sessão':'Repetir esta sessão'}</button>
      <a href="#/shortstudy/${order[(order.indexOf(key)+1)%order.length]}">Próxima sessão</a>
      <button data-page="review">Ver fila de revisão</button></div>`;
    return `<p>Quando voltar a esta aula, explique o mecanismo antes de abrir a resposta. Depois aplique a ideia em outro exemplo.</p>
      <div id="shortFinish" class="row">${item.choices ? '<button data-short-grade="2" class="primary">Concluir e agendar revisão</button>' :
      '<button data-short-grade="0">Preciso de ajuda</button><button data-short-grade="2">Consigo explicar</button>'}</div>`;
  }
  show(false);
}

function shortLessonSection(lesson) {
  return `<a class="academy-action" href="#/shortstudy/${esc(lesson.id)}">Sessão curta desta aula</a>`;
}
