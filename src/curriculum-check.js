function lessonSources(lesson) {
  const urls = [lesson.ref,...(lesson.sources ?? [])].filter((url) => typeof url === 'string' && /^https?:\/\//.test(url));
  return [...new Set(urls)];
}

function lessonAudit(lesson) {
  const record = ACADEMY_V24.reviews[lesson.id];
  const sources = [...new Set([...(record?.sources ?? []),...lessonSources(lesson)])];
  return {record,sources,label:record ? 'Recorte verificado' : sources.length ? 'Fonte registrada · conferência pendente' : 'Fonte direta pendente'};
}

function sourceCheckSection(lesson) {
  const {record,sources,label} = lessonAudit(lesson);
  return section('Fontes e verificação', `<p><strong>${esc(label)}</strong></p>
    ${record ? `<dl><dt>Data da consulta</dt><dd>${esc(record.date.split('-').reverse().join('/'))}</dd>
      <dt>Versão ou escopo</dt><dd>${esc(record.version)}</dd><dt>Execução verificada</dt><dd>${esc(record.practice)}</dd></dl>
      <p>${esc(record.limit)}</p>` : '<p>A data de revisão, a versão conferida e o resultado de execução aguardam um registro consolidado para esta aula.</p>'}
    ${sources.length ? `<ul>${sources.map((url) => `<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a></li>`).join('')}</ul>` : ''}`);
}

function renderCurriculumCheck() {
  const primary = new Map(v15Curriculum.flatMap((area) => area.ids.map((id) => [id,area.title])));
  const catalog = lessons.map((lesson) => ({lesson,area:primary.get(lesson.id),...lessonAudit(lesson)}));
  const verified = catalog.filter((row) => row.record).length;
  const sourced = catalog.filter((row) => row.sources.length).length;
  let page = 0;
  $('#main').innerHTML = `<section class="study-hero"><h1>Verificação do currículo</h1>
    <p>${catalog.length} aulas no catálogo · ${sourced} com fonte registrada · ${verified} recortes com registro de consulta e execução.</p>
    <button data-page="masterymap">Ver domínio por área</button>
  </section><section class="section">
    <div class="row">
      <label>Área <select id="checkArea"><option value="">Todas</option>${v15Curriculum.map((area) =>
        `<option>${esc(area.title)}</option>`).join('')}</select></label>
      <label>Situação <select id="checkStatus"><option value="">Todas</option><option value="verified">Recorte verificado</option>
        <option value="pending">Conferência pendente</option><option value="missing">Fonte direta pendente</option></select></label>
      <label>Buscar aula <input id="checkQuery" type="search"></label>
    </div>
    <p id="checkCount" role="status"></p><ul id="checkRows"></ul><div class="row">
      <button id="checkPrevious">Anterior</button><button id="checkNext">Próxima</button>
    </div>
  </section>`;
  function show() {
    const area = $('#checkArea').value;
    const status = $('#checkStatus').value;
    const query = normalizeSearch($('#checkQuery').value.trim());
    const filtered = catalog.filter((row) => {
      const kind = row.record ? 'verified' : row.sources.length ? 'pending' : 'missing';
      return (!area || row.area === area) && (!status || kind === status) &&
        normalizeSearch(row.lesson.id + ' ' + row.lesson.title).includes(query);
    });
    const size = 24;
    const start = page * size;
    $('#checkCount').textContent = filtered.length ? `Aulas ${start+1} a ${Math.min(start+size,filtered.length)} de ${filtered.length}` : 'Nenhuma aula encontrada.';
    $('#checkRows').innerHTML = filtered.slice(start,start+size).map(({lesson,label,area}) =>
      `<li><button data-lesson="${esc(lesson.id)}">${esc(lesson.title)}</button> · ${esc(area)} · ${esc(label)}</li>`).join('');
    $('#checkPrevious').disabled = page === 0;
    $('#checkNext').disabled = start + size >= filtered.length;
  }
  for (const field of ['#checkArea','#checkStatus','#checkQuery']) {
    $(field).oninput = () => { page = 0; show(); };
  }
  $('#checkPrevious').onclick = () => { page--; show(); };
  $('#checkNext').onclick = () => { page++; show(); };
  show();
}

function renderMasteryMap() {
  $('#main').innerHTML = `<section class="study-hero"><h1>Domínio por área</h1>
    <p>Comece pelos fundamentos e pelo percurso prioritário. Em cada área, use as aulas para construir uma entrega, testar o comportamento e repetir a decisão quando a situação mudar.</p>
    <div class="row"><button data-page="expertise">Avaliar especialidade em frontend</button><button data-page="curriculumcheck">Verificar fontes e versões</button><button data-page="studyplan">Mapa de estudos</button></div>
  </section><ol class="path-units">${ACADEMY_V24.mastery.map(([area,id,evidence,transfer]) => {
    const curriculum = v15Curriculum.find((entry) => entry.title === area);
    const definitions = curriculum.ids;
    const readings = definitions.filter((key) => state.done[key]).length;
    const sessions = definitions.filter((key) => state.shortStudy[key]?.finished).length;
    return `<li class="section"><h2>${esc(area)}</h2><p>${readings} de ${definitions.length} leituras · ${sessions} sessões concluídas</p>
      <p><strong>Evidência esperada</strong> ${esc(evidence)}</p><p><strong>Aplique de novo</strong> ${esc(transfer)}</p>
      <div class="row"><button data-lesson="${esc(id)}">Abrir aula de partida</button>
      <a href="#/shortstudy/${esc(id)}">Praticar em sessão curta</a></div></li>`;
  }).join('')}</ol>`;
}
