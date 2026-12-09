let saveDraftTimer;

function validDraftId(id) {
  return id === 'free' || Boolean(practiceFor(id)) || (id.startsWith('studio-') && Boolean(studioFor(id.slice(7))));
}

function readDraft(id, name, fallback) {
  return state.benchDrafts[id]?.[name] ?? fallback;
}

function flushDrafts() {
  if (saveDraftTimer === undefined) return;
  clearTimeout(saveDraftTimer);
  saveDraftTimer = undefined;
  persist();
}

function rememberDraft(id, name, value) {
  if (!validDraftId(id)) return;
  const draft = state.benchDrafts[id] ?? (state.benchDrafts[id] = {});
  draft[name] = value.slice(0,['evidence','prediction'].includes(name) ? 4000 : 16000);
  clearTimeout(saveDraftTimer);
  $('#draftStatus').textContent = 'Salvando rascunho…';
  saveDraftTimer = setTimeout(() => {
    flushDrafts();
    const status = $('#draftStatus');
    if (status) status.textContent = storageOK ? 'Rascunho salvo neste navegador.' : 'O navegador não salvou o rascunho. Exporte em Dados.';
  }, 280);
}

function bindDraft(id, name, field, fallback) {
  field.value = readDraft(id,name,fallback);
  field.addEventListener('input',() => {
    rememberDraft(id,name,field.value);
  });
}

addEventListener('pagehide',flushDrafts);
document.addEventListener('visibilitychange',() => {
  if (document.visibilityState === 'hidden') flushDrafts();
});
