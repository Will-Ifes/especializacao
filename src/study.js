function studyFor(id) {
  return ACADEMY_STUDY.find((step) => step.id === id);
}

function lessonStudyGuide(lesson) {
  const step = studyFor(lesson.id);
  if (!step) return '';
  return section('Roteiro deste exercício', `
    <p><strong>Ao final</strong> ${esc(step.goal)}</p>
    <h3>1. Veja o exemplo resolvido</h3>
    <p>${esc(step.instruction)}</p>
    <h3>2. Faça a prática com ajuda</h3>
    <p>${esc(step.practice)}</p>
    <p><strong>Resultado esperado</strong> ${esc(step.expected)}</p>
    <p><strong>Se o resultado for diferente</strong> ${esc(step.troubleshoot)}</p>
    <h3>3. Resolva outro cenário</h3>
    <p>${esc(step.challenge)}</p>
    <div class="row">${step.reviews.map((card,index) => `<button data-transfer="${esc(card.id)}">Caso de revisão ${index + 1}</button>`).join('')}</div>`);
}

function transferCards(id) {
  const legacy = ACADEMY_STUDY.flatMap((step) => step.reviews);
  const studio = ACADEMY_STUDIO.labs.map((step) => step.review);
  const cards = [...legacy,...studio,...ACADEMY_CASES.map((item) => item.review)];
  return id ? cards.filter((card) => cardLesson(card) === id) : cards;
}

function findTransferCard(id) {
  return transferCards().find((card) => card.id === id);
}

function cardLesson(card) {
  return card.id.split('-')[0];
}

function transferNumber(card) {
  return transferCards(cardLesson(card)).indexOf(card) + 1;
}

function isTransferScheduled(card) {
  const id = cardLesson(card);
  return Boolean(state.transferReview[card.id] || state.done[id] || state.review[id] || state.studioResults[id] || state.practiceResults?.[id]?.passed || state.practiceResults?.[id]?.evidence);
}

function availableTransfers(now = Date.now()) {
  return transferCards().filter((card) => {
    if (!isTransferScheduled(card)) return false;
    const dueAt = state.transferReview[card.id]?.due ?? state.review[cardLesson(card)]?.due ?? 0;
    return dueAt <= now;
  }).sort((a,b) => (state.transferReview[a.id]?.due ?? 0) - (state.transferReview[b.id]?.due ?? 0));
}

function renderTransferReview(cardId) {
  const cards = availableTransfers();
  const chosen = cardId ? findTransferCard(cardId) : null;
  if (chosen) return renderTransferCard(chosen);
  $('#main').innerHTML = `<section class="study-hero">
    <h1>Revisão com casos novos</h1>
    <p>Aplique o que estudou em outro cenário. Os cartões entram na fila depois da prática ou conclusão da aula.</p>
    <div class="row"><button data-page="review">Ver revisões das outras aulas</button><button data-page="prioritypath">Ver percurso prioritário</button><button data-page="studio">Ver laboratórios interativos</button></div>
  </section><section class="section"><h2>${cards.length} casos pendentes</h2>
    ${cards.length ? `<ul>${cards.map((item) => `<li><button data-transfer="${esc(item.id)}">${esc(byId[cardLesson(item)].title)}</button> · caso ${esc(transferNumber(item))}</li>`).join('')}</ul>`
    : '<p>As revisões aparecem na data programada. Se você acabou de concluir uma aula, também pode abrir seus casos diretamente nela.</p>'}
  </section>`;
}

function renderTransferCard(card) {
  const id = cardLesson(card);
  $('#main').innerHTML = `<section class="study-hero"><h1>Caso de revisão ${esc(transferNumber(card))}</h1>
    <p>${esc(byId[id].title)}</p><div class="row"><button data-page="transferreview">Voltar às revisões</button>
    <button data-lesson="${esc(id)}">Consultar aula</button></div></section>
    <section class="section"><h2>Resolva em outro contexto</h2><p>${esc(card.prompt)}</p>
    <label for="transferAnswer">Escreva a hipótese e a decisão</label>
    <textarea id="transferAnswer" rows="5" maxlength="4000"></textarea>
    <div class="row"><button id="transferReveal" class="primary">Comparar resposta</button>
    <button id="transferSkip">Consultar sem responder</button></div>
    <p id="transferFeedback" role="status"></p>
    <div id="transferRating" hidden><p>Como foi a tentativa?</p>
      <div class="row"><button data-transfer-score="0">Preciso tentar novamente</button>
      <button data-transfer-score="1">Resolvi com ajuda</button><button data-transfer-score="2">Resolvi sozinho</button></div>
    </div></section>`;
  function reveal(skip) {
    if (!skip && !$('#transferAnswer').value.trim()) {
      $('#transferFeedback').textContent = 'Escreva sua hipótese antes de comparar.';
      $('#transferAnswer').focus();
      return;
    }
    $('#transferFeedback').textContent = card.answer;
    $('#transferRating').hidden = false;
    $('[data-transfer-score="2"]').disabled = skip;
  }
  $('#transferReveal').onclick = () => reveal(false);
  $('#transferSkip').onclick = () => reveal(true);
  $('#transferRating').onclick = (event) => {
    const choice = event.target.closest('button[data-transfer-score]');
    if (!choice) return;
    const score = Number(choice.dataset.transferScore);
    const previous = state.transferReview[card.id]?.streak ?? 0;
    const streak = score === 2 ? Math.min(5,previous + 1) : 0;
    const delay = score === 0 ? 600000 : (score === 1 ? 1 : Math.min(30,3 * streak)) * 86400000;
    state.transferReview[card.id] = { due:Date.now() + delay, streak, score, answer:$('#transferAnswer').value.trim() };
    persist();
    navigate('transferreview');
  };
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-transfer]');
  if (button) navigate('transferreview',button.dataset.transfer);
});
