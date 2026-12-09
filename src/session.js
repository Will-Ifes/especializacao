const studySections = {
  predict: ['Pratique antes de consultar','Prática ativa','Explique como em uma prática técnica'],
  practice: ['Prática desta etapa','Laboratório interativo','Roteiro deste exercício','Desafio de implementação'],
  compare: ['Como foi aplicado em produção','Resolva uma variação','02 · Código de referência'],
  demonstrate: ['Valide esta competência','Evidência de domínio','Matriz de domínio','Versão, prática e defesa','Critérios de domínio'],
};

function bindLessonSession(lesson, article, headings, toolbar) {
  const available = [...headings];
  const findPhase = (key) => studySections[key].map((title) => available.find((heading) => heading.textContent === title)).find(Boolean);
  const phaseTargets = {
    understand: article.querySelector('.lessonhead'),
    predict: findPhase('predict'),
    practice: findPhase('practice'),
    compare: findPhase('compare'),
    demonstrate: findPhase('demonstrate') ??
      available.find((heading) => /evidência|avaliação|domínio/i.test(heading.textContent)),
  };
  const phases = [['understand','Entenda'],['predict','Preveja'],['practice','Pratique'],['compare','Compare'],['demonstrate','Demonstre']];
  const flow = document.createElement('nav');
  flow.setAttribute('aria-label','Etapas desta aula');
  flow.className = 'lesson-flow';
  const jump = (target) => {
    target.tabIndex = -1;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start',behavior:'instant'});
    state.lessonPositions[lesson.id] = Math.round(window.scrollY);
    persist();
  };
  for (const [key,label] of phases) {
    const target = phaseTargets[key];
    if (!target) continue;
    const control = document.createElement('button');
    control.textContent = label;
    control.onclick = () => jump(target);
    flow.append(control);
  }
  toolbar.after(flow);
  let rememberTimer;
  const remember = () => {
    if (active !== 'lesson' || activeId !== lesson.id) return;
    const position = Math.round(window.scrollY);
    if (position !== (state.lessonPositions[lesson.id] ?? 0)) {
      state.lessonPositions[lesson.id] = position;
      persist();
    }
  };
  const watch = () => {
    clearTimeout(rememberTimer);
    rememberTimer = setTimeout(remember,180);
  };
  addEventListener('scroll',watch,{passive:true});
  addEventListener('pagehide',remember);
  const onLeave = stopLab;
  stopLab = () => {
    onLeave();
    clearTimeout(rememberTimer);
    removeEventListener('scroll',watch);
    removeEventListener('pagehide',remember);
    remember();
  };
}

function recordStudyWorkspace(page, id) {
  if ((page === 'studio' || page === 'workbench') && id && pathForLesson(byId[id]) === 'priority') {
    rememberPathLesson(byId[id]);
    state.activePractice = {page,id};
    persist();
  } else if (page === 'lesson' && id && pathForLesson(byId[id]) === 'priority' && state.activePractice) {
    state.activePractice = null;
    persist();
  }
}

function restoreStudyWorkspace(raw, target) {
  for (const [id,value] of Object.entries(raw.lessonPositions ?? {})) {
    if (Object.hasOwn(byId,id) && Number.isInteger(value) && value >= 0 && value <= 100000) {
      target.lessonPositions[id] = value;
    }
  }
  const saved = raw.activePractice;
  if (byId[saved?.id] && pathForLesson(byId[saved.id]) === 'priority' &&
      ((saved.page === 'studio' && studioFor(saved.id)) || (saved.page === 'workbench' && practiceFor(saved.id)))) {
    target.activePractice = {page:saved.page,id:saved.id};
  }
}

function resumeLesson(id) {
  const position = state.lessonPositions[id] ?? 0;
  navigate('lesson',id);
  requestAnimationFrame(() => {
    if (active === 'lesson' && activeId === id) window.scrollTo({top:position,behavior:'instant'});
  });
}

function mobileWorkshop(draftId, groups, onChange, options = ['code','preview','result']) {
  const media = matchMedia('(max-width: 700px)');
  const labels = {code:'Código',preview:'Prévia',result:'Resultado'};
  let current = readDraft(draftId,'panel','code');
  if (!options.includes(current)) current = options[0];
  const nav = document.createElement('div');
  nav.className = 'workshop-switch row';
  nav.setAttribute('role','group');
  nav.setAttribute('aria-label','Painéis do laboratório');
  const controls = options.map((key) => {
    const control = document.createElement('button');
    control.type = 'button';
    control.textContent = labels[key];
    control.onclick = () => show(key,true);
    nav.append(control);
    return control;
  });
  function refresh() {
    nav.hidden = !media.matches;
    groups.forEach(([element,visible]) => {
      element.hidden = media.matches && !visible.includes(current);
    });
    controls.forEach((control,index) => control.setAttribute('aria-pressed',String(options[index] === current)));
    onChange?.(media.matches,current);
  }
  function show(key, save = true) {
    if (!media.matches) return;
    current = key;
    if (save) rememberDraft(draftId,'panel',key);
    refresh();
  }
  media.addEventListener('change',refresh);
  const onLeave = stopLab;
  stopLab = () => { media.removeEventListener('change',refresh); onLeave(); };
  refresh();
  return {nav,show,refresh};
}
