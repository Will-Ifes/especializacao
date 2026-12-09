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

function renderExpertise() {
  const criteria = [
    ['Linguagem e plataforma', 'Explique com um exemplo executável a ordem entre tarefas, microtarefas e renderização. Mostre como separou tipos estáticos de dados em execução e teste entradas inválidas.', 'V18TS01'],
    ['Decisões de interface', 'Implemente um fluxo completo em React ou Angular e compare com uma alternativa. Justifique o estado que fica na URL, no componente ou no servidor. Demonstre como evita respostas obsoletas.', 'V18API01'],
    ['Acessibilidade e confiabilidade', 'Demonstre o fluxo com teclado e leitor de tela. Acrescente testes para foco, estado de erro, tentativa de recuperação e uma regressão observada.', 'V18WEB01'],
    ['Desempenho medido', 'Colete uma linha de base em condições reproduzíveis. Corrija um gargalo, repita a medição e mostre o impacto e o custo da mudança.', 'V17FQ01'],
    ['Entrega e operação', 'Entregue uma mudança com prévia, critérios de publicação e reversão. Em operação, investigue uma falha e registre o que mediu antes de decidir.', 'V17REL08'],
    ['Autonomia e influência técnica', 'Apresente uma decisão com alternativas a outra pessoa, receba revisão e faça os ajustes. Repita a competência em um segundo contexto sem roteiro passo a passo.', 'V18DONE'],
  ];
  $('#main').innerHTML = `<section class="study-hero">
    <h1>Evidências de especialidade em frontend</h1>
    <p>O curso dá repertório e prática. A especialidade fica demonstrável quando você resolve problemas ambíguos com autonomia, mede o resultado e orienta outras pessoas na decisão.</p>
  </section>
  <section class="section"><h2>O que demonstrar</h2>
    <ol>${criteria.map(([title,evidence,id]) => `<li><h3>${esc(title)}</h3><p>${esc(evidence)}</p>
    <button data-lesson="${id}">Ver aula de apoio</button></li>`).join('')}</ol>
  </section><section class="section">
    <h2>Prepare a revisão de um projeto</h2>
    <p>Registre problema, restrições e linha de base. Anexe o código e o teste ou a medição. Explique a decisão, a alternativa descartada e o resultado observado. Peça uma revisão técnica e aplique a mesma habilidade em outro contexto depois.</p>
    <p>Há três evidências progressivas. Primeiro resolva com o roteiro. Depois resolva uma variação por conta própria. Por fim demonstre em um projeto real ou equivalente, com revisão independente e resultado verificável.</p>
    <p>O SFIA relaciona responsabilidade profissional a autonomia, orientação técnica e entrega avaliada. Esses elementos inspiram a rubrica da Academy.</p>
    <p><a href="https://sfia-online.org/en/sfia-9/responsibilities/level-5" target="_blank" rel="noopener noreferrer">SFIA 9 · responsabilidade e autonomia</a></p>
    <div class="row"><button data-lesson="V17REL08">Projeto final</button><button data-page="applied">Casos reais de engenharia</button></div>
  </section>`;
}
