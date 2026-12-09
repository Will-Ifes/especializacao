function appliedCaseFor(id) {
  return ACADEMY_CASES.find((item) => item.id === id);
}

function appliedCaseLink(item) {
  return `<a href="${routeHash({page:'applied',id:item.id})}">${esc(item.organization)} · ${esc(item.title)}</a>`;
}

function appliedCaseSection(lesson) {
  const items = ACADEMY_CASES.filter((item) => item.lessons.includes(lesson.id));
  if (!items.length) return '';
  return section('Como foi aplicado em produção', `<ul>${items.map((item) =>
    `<li>${appliedCaseLink(item)}<p>${esc(item.outcome)}</p></li>`).join('')}</ul>`);
}

function renderAppliedCases(id) {
  const selected = appliedCaseFor(id);
  if (selected) {
    renderAppliedCase(selected);
    return;
  }
  const areas = [...new Set(ACADEMY_CASES.map((item) => item.area))];
  $('#main').innerHTML = `<section class="study-hero">
    <h1>Casos reais de engenharia</h1>
    <p>Compare as decisões e os resultados publicados. Use a prática de cada caso para descobrir o que se aplica ao seu projeto.</p>
    <div class="row"><button data-page="studyplan">Mapa de estudos</button><button data-page="expertise">Evidências de especialidade</button></div>
  </section><section class="section">
    <label for="appliedArea">Área</label>
    <select id="appliedArea"><option value="">Todas as áreas</option>${areas.map((area) =>
      `<option value="${esc(area)}">${esc(area)}</option>`).join('')}</select>
    <p id="appliedCount" role="status"></p>
    <ul id="appliedList" class="applied-list"></ul>
  </section>`;
  const field = $('#appliedArea');
  const render = () => {
    const items = ACADEMY_CASES.filter((item) => !field.value || item.area === field.value);
    $('#appliedCount').textContent = items.length + (items.length === 1 ? ' caso' : ' casos');
    $('#appliedList').innerHTML = items.map((item) => `<li>${appliedCaseLink(item)}
      <p class="muted">${esc(item.area)} · ${esc(item.kind)} · ${esc(item.period)}</p></li>`).join('');
  };
  field.addEventListener('change',render);
  render();
}

function renderAppliedCase(item) {
  $('#main').innerHTML = `<section class="study-hero">
    <h1>${esc(item.title)}</h1>
    <p>${esc(item.organization)} · ${esc(item.period)} · ${esc(item.kind)}</p>
    <button data-page="applied">Voltar aos casos reais</button>
  </section>
  <section class="section">
    <h2>Decisão e resultado</h2>
    <h3>Problema</h3><p>${esc(item.context)}</p>
    <h3>O que a equipe fez</h3><p>${esc(item.decision)}</p>
    <h3>Resultado publicado</h3><p>${esc(item.outcome)}</p>
    <h3>O que a evidência permite concluir</h3><p>${esc(item.limit)}</p>
    <ul>${item.sources.map(({label,url}) => `<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a></li>`).join('')}</ul>
  </section>
  <section class="section">
    <h2>Aplique em outro contexto</h2>
    <p>${esc(item.practice)}</p>
    <p><strong>Evidência esperada</strong> ${esc(item.criteria)}</p>
    <div class="row"><button data-transfer="${esc(item.review.id)}">Responder ao caso de revisão</button>
      ${item.lab ? `<a href="#/studio/${esc(item.lab)}">Abrir laboratório relacionado</a>` : ''}</div>
  </section>
  <section class="section"><h2>Aulas relacionadas</h2><ul>${item.lessons.map((id) =>
    `<li><button data-lesson="${esc(id)}">${esc(byId[id].title)}</button></li>`).join('')}</ul></section>`;
}
