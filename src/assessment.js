const assessmentVersion = 1;
const repeatDelay = 7 * 86400000;
const projectFields = [
  ['problem','Problema e restrições'],
  ['decision','Alternativas e decisão'],
  ['result','Teste ou medição antes e depois'],
  ['artifact','Artefato, versão e instruções para reproduzir'],
];
const reviewFields = [
  ['reproducible','Consegui reproduzir a evidência no artefato indicado.'],
  ['decision','A decisão compara alternativas e usa os dados apresentados.'],
  ['quality','O projeto atende ao critério específico desta competência.'],
];

function competencyFor(id) {
  return ACADEMY_COMPETENCIES.find((item) => item.id === id);
}

function assessmentLessonSection(lesson) {
  const item = ACADEMY_COMPETENCIES.find((entry) => entry.lesson === lesson.id);
  if (!item) return '';
  return section('Valide esta competência', `<p>${esc(item.goal)}</p>
    <a href="#/expertise/${item.id}">Abrir desafio de ${esc(item.title)}</a>`);
}

function assessmentText(value, max = 4000) {
  return typeof value === 'string' && value.length <= max ? value.trim() : '';
}

function assessmentTime(value) {
  return Number.isSafeInteger(value) && value > 0 && value <= Date.now() ? value : 0;
}

function assessmentAttempt(value) {
  const code = assessmentText(value?.code,16000);
  const at = assessmentTime(value?.at);
  return code && at ? {code,at} : undefined;
}

function assessmentProject(value) {
  const fields = projectFields.map(([key]) => [key,assessmentText(value?.[key])]);
  return fields.every(([,text]) => text) ? Object.fromEntries(fields) : undefined;
}

function assessmentReview(value) {
  const reviewer = assessmentText(value?.reviewer,120);
  const feedback = assessmentText(value?.feedback);
  const checked = Object.fromEntries(reviewFields.map(([key]) => [key,value?.checked?.[key] === true]));
  if (!reviewer || !feedback) return;
  if (!['approved','changes'].includes(value.decision)) return;
  if (value.decision === 'approved' && Object.values(checked).some((item) => !item)) return;
  return {reviewer,feedback,decision:value.decision,checked};
}

function restoreAssessment(raw, target) {
  for (const item of ACADEMY_COMPETENCIES) {
    const saved = raw.assessment?.[item.id];
    if (!saved || typeof saved !== 'object') continue;
    const initial = assessmentAttempt(saved.initial);
    const repeat = assessmentAttempt(saved.repeat);
    const project = assessmentProject(saved.project);
    const review = assessmentReview(saved.review);
    const entry = {
      drafts: {
        initial: typeof saved.drafts?.initial === 'string' ? saved.drafts.initial.slice(0,16000) : undefined,
        repeat: typeof saved.drafts?.repeat === 'string' ? saved.drafts.repeat.slice(0,16000) : undefined,
      }
    };
    if (initial) entry.initial = initial;
    if (repeat && initial && repeat.at >= initial.at + repeatDelay) entry.repeat = repeat;
    if (project) entry.project = project;
    if (review && initial && entry.repeat && project && /^[a-f0-9]{64}$/.test(saved.review.reference)) {
      entry.review = {...review,reference:saved.review.reference};
    }
    target.assessment[item.id] = entry;
  }
}

function competencyStatus(item, entry = state.assessment[item.id]) {
  if (!entry?.initial) return state.done[item.lesson] ? 'Estudada · desafio pendente' : 'Estudo e desafio pendentes';
  if (!entry.project) return 'Demonstrada · projeto pendente';
  if (!entry.repeat) return 'Evidência de projeto registrada · reteste pendente';
  if (entry.review?.decision === 'approved') return 'Projeto revisado · aprovação externa declarada';
  if (entry.review?.decision === 'changes') return 'Revisão recebida · ajustes solicitados';
  return 'Pronta para revisão independente';
}

function portfolioDocument() {
  return {kind:'academy-portfolio', version:assessmentVersion, generatedAt:new Date().toISOString(),
    competencies:ACADEMY_COMPETENCIES.map((item) => {
      const {initial,repeat,project,review} = state.assessment[item.id] ?? {};
      return {id:item.id,title:item.title,status:competencyStatus(item),initial,repeat,project,review};
    })};
}

function downloadAssessment(filename, value) {
  const json = typeof value !== 'string';
  const data = json ? JSON.stringify(value,null,2) + '\n' : value;
  const url = URL.createObjectURL(new Blob([data],{type:json ? 'application/json' : 'text/markdown;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}

async function assessmentFile(field) {
  const file = field.files[0];
  field.value = '';
  if (!file || file.size > 300000) throw new Error('Selecione um arquivo JSON da Academy de até 300 KB.');
  try { return JSON.parse(await file.text()); }
  catch { throw new Error('Abra um arquivo JSON exportado pela Academy.'); }
}

function reviewPayload(id, entry) {
  return {version:assessmentVersion,id,initial:entry.initial,repeat:entry.repeat,project:entry.project};
}

function verifiedPayload(raw) {
  const item = competencyFor(raw?.id);
  const initial = assessmentAttempt(raw?.initial);
  const repeat = assessmentAttempt(raw?.repeat);
  const project = assessmentProject(raw?.project);
  if (raw?.version !== assessmentVersion || !item || !initial || !repeat || !project ||
      repeat.at < initial.at + repeatDelay) throw new Error('O pedido precisa conter projeto e dois desafios válidos, com o intervalo previsto.');
  return reviewPayload(item.id,{initial,repeat,project});
}

async function evidenceReference(payload) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  const digest = await crypto.subtle.digest('SHA-256',bytes);
  return [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2,'0')).join('');
}

function assessmentDate(at) {
  return new Intl.DateTimeFormat('pt-BR',{ dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo' }).format(at);
}

function portfolioMarkdown() {
  const lines = ['# Portfólio de frontend','',
    'As aprovações externas refletem os pareceres declarados e registrados na Academy.',''];
  for (const entry of portfolioDocument().competencies) {
    lines.push(`## ${entry.title}`,'',entry.status,'');
    if (entry.initial) lines.push('Desafio aprovado em ' + assessmentDate(entry.initial.at) + '.','');
    if (entry.repeat) lines.push('Reteste aprovado em ' + assessmentDate(entry.repeat.at) + '.','');
    if (entry.project) {
      for (const [key,label] of projectFields) lines.push('### ' + label,'',entry.project[key],'');
    }
    if (entry.review) lines.push('### Parecer externo','',entry.review.reviewer,'',entry.review.feedback,'');
  }
  return lines.join('\n');
}

function renderExpertise(id) {
  const item = competencyFor(id);
  if (item) { renderCompetency(item); return; }
  const pending = ACADEMY_COMPETENCIES.find(({id}) => state.assessment[id]?.review?.decision !== 'approved');
  const accepted = ACADEMY_COMPETENCIES.filter(({id}) => state.assessment[id]?.review?.decision === 'approved').length;
  $('#main').innerHTML = `<section class="study-hero">
    <h1>Evidências de especialidade em frontend</h1>
    <p>${accepted} de ${ACADEMY_COMPETENCIES.length} competências com aprovação externa registrada. ${pending ? 'Use a próxima competência para encontrar o que falta demonstrar.' : 'Dossiê completo para apresentação profissional.'}</p>
    <div class="row">
      ${pending ? `<a class="academy-action" href="#/expertise/${pending.id}">Continuar em ${esc(pending.title)}</a>` : ''}
      <button id="exportPortfolioMarkdown">Baixar portfólio para leitura</button>
      <button id="exportPortfolio">Exportar portfólio JSON</button>
      <button data-page="expertreview">Revisar o trabalho de outra pessoa</button>
    </div>
  </section>
  <section class="section"><h2>Competências e evidências</h2>
    <p>Os testes verificam o comportamento do código. A pessoa revisora verifica a decisão, o artefato e o resultado do projeto. Nesta edição offline, a identidade da pessoa revisora é declarada no arquivo.</p>
    <div class="school-grid studio-grid">${ACADEMY_COMPETENCIES.map((entry) => `<article class="studio-card">
      <h3><a href="#/expertise/${entry.id}">${esc(entry.title)}</a></h3>
      <p>${esc(entry.goal)}</p><strong>${esc(competencyStatus(entry))}</strong>
      <button data-lesson="${entry.lesson}">Ver aula de apoio</button>
    </article>`).join('')}</div>
  </section>
  <section class="section"><h2>Projeto integrado</h2>
    <p>Use o mesmo projeto para demonstrar várias competências. Registre a evidência específica de cada uma. O projeto final orienta interface, operação e evolução.</p>
    <div class="row"><button data-lesson="V17REL08">Abrir projeto final</button><button data-page="applied">Ver casos reais</button></div>
  </section>`;
  $('#exportPortfolioMarkdown').onclick = () => downloadAssessment('Academy_Portfolio_V23.md',portfolioMarkdown());
  $('#exportPortfolio').onclick = () => downloadAssessment('Academy_Portfolio_V23.json',portfolioDocument());
}

function renderCompetency(item) {
  const entry = state.assessment[item.id] ??= {drafts:{}};
  const due = entry.initial ? entry.initial.at + repeatDelay : 0;
  const canRepeat = Boolean(due && due <= Date.now());
  const readyForReview = Boolean(entry.initial && entry.repeat && entry.project);
  $('#main').innerHTML = `<section class="study-hero"><h1>${esc(item.title)}</h1>
    <p>${esc(item.goal)}</p><p><strong>${esc(competencyStatus(item))}</strong></p>
    <div class="row"><button data-page="expertise">Voltar às competências</button><button data-lesson="${item.lesson}">Abrir aula de apoio</button></div>
  </section>
  <section class="section"><h2>1. Desafio individual</h2>
    <p>Implemente a função <code>resolver(entrada)</code>. A bancada executa casos locais e guarda o código aprovado com a data.</p>
    ${challengeMarkup(item,'initial')}
  </section>
  <section class="section"><h2>2. Evidência de projeto</h2>
    <p>${esc(item.project)}</p>
    <form id="competencyProject">${projectFields.map(([key,label]) =>
      `<label for="project-${key}">${label}</label><textarea id="project-${key}" name="${key}" required maxlength="4000" rows="3">${esc(entry.project?.[key] ?? '')}</textarea>`).join('')}
      <button type="submit">Salvar evidência de projeto</button><p id="projectStatus" role="status"></p>
    </form>
  </section>
  <section class="section"><h2>3. Aplicação em outro contexto</h2>
    ${canRepeat ? challengeMarkup(item,'repeat') : due
      ? `<p>O novo cenário abre após sete dias, em ${esc(assessmentDate(due))} no horário de Brasília.</p>`
      : '<p>O intervalo de sete dias começa quando você aprovar o primeiro desafio.</p>'}
  </section>
  <section class="section"><h2>4. Revisão independente</h2>
    <p>${esc(item.quality)}</p>
    ${readyForReview ? `<p>Envie o arquivo de solicitação à pessoa revisora. Ela abre a opção <strong>Revisar o trabalho de outra pessoa</strong> na Academy e devolve a decisão em JSON.</p>
    <div class="row"><button id="exportReview">Exportar solicitação</button>
      <label for="importReview">Importar decisão da revisão</label><input id="importReview" type="file" accept=".json,application/json"></div>` :
      '<p>O pedido de revisão fica disponível depois da evidência de projeto e dos dois desafios.</p>'}
    <p id="assessmentReviewStatus" role="status">${entry.review ? esc(`${entry.review.reviewer} · ${entry.review.decision === 'approved' ? 'Aprovada' : 'Ajustes solicitados'} · ${entry.review.feedback}`) : ''}</p>
  </section>`;
  bindChallenges(item,entry,canRepeat);
  $('#competencyProject').onsubmit = (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const project = assessmentProject(data);
    if (!project) { $('#projectStatus').textContent = 'Preencha todos os campos com informações reproduzíveis.'; return; }
    if (JSON.stringify(entry.project) === JSON.stringify(project)) {
      $('#projectStatus').textContent = 'Evidência já está salva.';
      return;
    }
    entry.project = project;
    delete entry.review;
    persist();
    renderCompetency(item);
    $('#projectStatus').textContent = storageOK ? 'Evidência de projeto registrada.' : 'Salva nesta sessão. Exporte o portfólio.';
    $('#projectStatus').tabIndex = -1;
    $('#projectStatus').focus();
  };
  if (readyForReview) bindReviewExchange(item,entry);
}

function challengeMarkup(item, stage) {
  const challenge = item.stages[stage === 'initial' ? 0 : 1];
  const entry = state.assessment[item.id];
  const template = 'function resolver(entrada) {\n  // Implemente o contrato da atividade.\n}\n';
  return `<p>${esc(challenge.context)}</p><p>${esc(challenge.contract)}</p>
    <details><summary>Ver uma entrada de exemplo</summary><pre><code>${esc(JSON.stringify(challenge.cases[0].call[0],null,2))}</code></pre></details>
    <label for="challenge-${stage}">Código JavaScript do ${stage === 'initial' ? 'desafio' : 'reteste'}</label>
    <textarea id="challenge-${stage}" rows="8" spellcheck="false" maxlength="16000">${esc(entry.drafts[stage] ?? entry[stage]?.code ?? template)}</textarea>
    <button id="verify-${stage}" class="primary">Verificar ${stage === 'initial' ? 'desafio' : 'reteste'}</button>
    <p id="challenge-status-${stage}" role="status">${entry[stage] ? esc('Aprovado em ' + assessmentDate(entry[stage].at) + '.') : ''}</p>
    <ol id="challenge-cases-${stage}"></ol><div id="challenge-runner-${stage}"></div>`;
}

function bindChallenges(item, entry, canRepeat) {
  const stopByStage = {};
  stopLab?.();
  stopLab = () => Object.values(stopByStage).forEach((stop) => stop());
  for (const stage of canRepeat ? ['initial','repeat'] : ['initial']) {
    const editor = $(`#challenge-${stage}`);
    const status = $(`#challenge-status-${stage}`);
    const list = $(`#challenge-cases-${stage}`);
    const run = $(`#verify-${stage}`);
    editor.oninput = () => { entry.drafts[stage] = editor.value; persist(); };
    run.onclick = () => {
      const code = editor.value.trim();
      if (!code) { status.textContent = 'Escreva a função antes de verificar.'; editor.focus(); return; }
      list.replaceChildren();
      run.disabled = true;
      status.textContent = 'Executando verificações…';
      const {cases} = item.stages[stage === 'initial' ? 0 : 1];
      stopByStage[stage] = runIsolated({code,entry:'resolver',cases},$(`#challenge-runner-${stage}`),(message) => {
        if (message.kind === 'case') {
          const row = document.createElement('li');
          row.textContent = (message.passed ? 'Passou · ' : 'Falhou · ') + message.title + ' · ' + message.value;
          list.append(row);
        }
        if (!['done','error'].includes(message.kind)) return;
        run.disabled = false;
        if (message.kind !== 'done' || !message.passed) {
          status.textContent = message.kind === 'error' ? message.value : 'Revise os casos que falharam.';
          return;
        }
        const previous = entry[stage];
        if (!previous) {
          entry[stage] = {at:Date.now(),code};
          persist();
          const results = [...list.children];
          renderCompetency(item);
          $(`#challenge-cases-${stage}`).append(...results);
          const destination = $(`#challenge-status-${stage}`);
          destination.textContent = 'Todos os testes passaram. Evidência registrada.';
          destination.tabIndex = -1;
          destination.focus();
        } else status.textContent = 'Todos os testes passaram. O portfólio conserva a primeira solução aprovada.';
      });
    };
  }
}

function bindReviewExchange(item, entry) {
  const status = $('#assessmentReviewStatus');
  $('#exportReview').onclick = async () => {
    try {
      const payload = verifiedPayload(reviewPayload(item.id,entry));
      downloadAssessment('Academy_Revisao_' + item.id + '.json',{kind:'academy-review-request',payload,reference:await evidenceReference(payload)});
      status.textContent = 'Solicitação exportada. Envie-a diretamente à pessoa revisora.';
    } catch (error) { status.textContent = 'Não foi possível exportar. ' + error.message; }
  };
  $('#importReview').onchange = async (event) => {
    try {
      const raw = await assessmentFile(event.currentTarget);
      const revision = reviewPayload(item.id,entry);
      const reference = await evidenceReference(verifiedPayload(revision));
      const review = assessmentReview(raw);
      if (raw?.kind !== 'academy-review-decision' || raw.version !== assessmentVersion ||
          raw.id !== item.id || raw.reference !== reference || !review ||
          JSON.stringify(revision) !== JSON.stringify(reviewPayload(item.id,entry))) {
        throw new Error('A decisão precisa corresponder à versão atual das suas evidências e trazer um parecer válido.');
      }
      entry.review = {...review,reference};
      persist();
      if (active !== 'expertise' || !status.isConnected) return;
      renderCompetency(item);
      $('#assessmentReviewStatus').tabIndex = -1;
      $('#assessmentReviewStatus').focus();
    } catch (error) { status.textContent = error.message; }
  };
}

function renderExpertReviewer() {
  $('#main').innerHTML = `<section class="study-hero"><h1>Revisão independente de projeto</h1>
    <p>Abra a solicitação da pessoa estudante. Reproduza o artefato no ambiente indicado e registre seu parecer. A decisão será baixada para você enviar à pessoa estudante.</p>
    <button data-page="expertise">Voltar às competências</button>
  </section><section class="section">
    <label for="reviewRequest">Arquivo de solicitação de revisão</label><input id="reviewRequest" type="file" accept=".json,application/json">
    <p id="reviewImportStatus" role="status"></p><div id="reviewBody"></div>
  </section>`;
  let lastRead = 0;
  $('#reviewRequest').onchange = async (event) => {
    const attempt = ++lastRead;
    const status = $('#reviewImportStatus');
    const body = $('#reviewBody');
    stopLab();
    body.replaceChildren();
    status.textContent = '';
    try {
      const raw = await assessmentFile(event.currentTarget);
      const payload = verifiedPayload(raw?.payload);
      if (raw.kind !== 'academy-review-request' || raw.reference !== await evidenceReference(payload)) {
        throw new Error('A solicitação está incompleta ou o conteúdo foi alterado.');
      }
      if (attempt !== lastRead || !body.isConnected) return;
      mountReviewer(body,payload,raw.reference,status);
    } catch (error) {
      if (attempt === lastRead) status.textContent = error.message;
    }
  };
}

function mountReviewer(body,payload,reference,status) {
  const item = competencyFor(payload.id);
  body.innerHTML = `<h2>${esc(item.title)}</h2><p>${esc(item.quality)}</p>
    <dl>${projectFields.map(([key,name]) => `<dt><strong>${name}</strong></dt><dd><pre>${esc(payload.project[key])}</pre></dd>`).join('')}</dl>
    <details><summary>Ver os dois desafios apresentados</summary>
      ${[['Desafio',payload.initial],['Reteste',payload.repeat]].map(([name,attempt]) =>
        `<h3>${name} · ${esc(assessmentDate(attempt.at))}</h3><pre><code>${esc(attempt.code)}</code></pre>`).join('')}
    </details>
    <button id="reviewVerifyCodes">Verificar os dois códigos submetidos</button><p id="reviewVerifyStatus" role="status"></p><div id="reviewRunner"></div>
    <form id="reviewDecision">
      <label for="reviewerName">Nome da pessoa revisora</label><input id="reviewerName" name="reviewer" required maxlength="120">
      <fieldset><legend>Critérios conferidos</legend>${reviewFields.map(([key,label]) =>
        `<label><input name="check-${key}" type="checkbox"> ${label}</label>`).join('')}</fieldset>
      <label for="reviewVerdict">Parecer</label><select id="reviewVerdict" name="decision">
        <option value="changes">Solicitar ajustes</option><option value="approved">Aprovar evidência</option></select>
      <label for="reviewFeedback">Feedback e como você reproduziu o resultado</label>
      <textarea id="reviewFeedback" name="feedback" required maxlength="4000" rows="4"></textarea>
      <button type="submit">Baixar decisão da revisão</button><p id="reviewDecisionStatus" role="status"></p>
    </form>`;
  status.textContent = 'Solicitação carregada.';
  let codesVerified = false;
  const runButton = $('#reviewVerifyCodes');
  const runStatus = $('#reviewVerifyStatus');
  const runner = $('#reviewRunner');
  let cancel = () => {};
  const cancelReview = () => { cancel(); };
  stopLab = cancelReview;
  runButton.onclick = () => {
    codesVerified = false;
    runButton.disabled = true;
    runStatus.textContent = 'Verificando os códigos…';
    function checkStage(index) {
      const code = index === 0 ? payload.initial.code : payload.repeat.code;
      cancel = runIsolated({code,entry:'resolver',cases:item.stages[index].cases},runner,(value) => {
        if (!['done','error'].includes(value.kind)) return;
        if (value.passed && index === 0) { checkStage(1); return; }
        codesVerified = value.passed === true;
        runButton.disabled = false;
        runStatus.textContent = codesVerified ? 'Os dois códigos passaram.' : 'Uma das soluções submetidas falhou nos testes.';
      });
    }
    checkStage(0);
  };
  $('#reviewDecision').onsubmit = (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const checked = Object.fromEntries(reviewFields.map(([key]) => [key,data['check-' + key] === 'on']));
    const value = assessmentReview({...data,checked});
    if (value?.decision === 'approved' && !codesVerified) {
      $('#reviewDecisionStatus').textContent = 'Execute e aprove os dois códigos submetidos antes de concluir a revisão.';
      return;
    }
    if (!value) {
      $('#reviewDecisionStatus').textContent = 'Inclua feedback e confirme os três critérios para aprovar.';
      return;
    }
    downloadAssessment('Academy_Parecer_' + item.id + '.json',{
      kind:'academy-review-decision',version:assessmentVersion,id:item.id,reference,...value
    });
    $('#reviewDecisionStatus').textContent = 'Parecer pronto para enviar à pessoa estudante.';
  };
}
