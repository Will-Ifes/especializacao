const routePages = new Set([
  'home','shortstudy','curriculumcheck','masterymap','applied','expertise','expertreview','studyplan','studio','catalog','diagnostic','prioritypath','frontendpath','cloudpath','cloudlabs',
  'priorityreview','frontendreview','cloudreview','review','transferreview','workbench','glossary',
  'resources','lesson','coverage','labs','interview','exam15','mastery15','defense15','curriculum15',
  'reactmastery','angularmastery','nextmastery','performancemastery','devtoolsmastery',
  'careermastery','saasmastery','backendmastery','foundationsmastery',
]);
let renderedRoute = '';

function checkedRoute(page, id = null) {
  if (!routePages.has(page)) return { page:'home', id:null };
  if (page === 'lesson' && !Object.hasOwn(byId,id)) return { page:'home', id:null };
  if (page === 'workbench' && id !== null && !practiceFor(id)) return { page, id:null };
  if (page === 'labs' && id !== null && !Object.hasOwn(labInfo,id)) return { page,id:null };
  if (page === 'cloudlabs' && id !== null && !ACADEMY_PRACTICE.labs.some((lab) => lab.id === id)) return { page, id:null };
  if (page === 'transferreview' && id !== null && !findTransferCard(id)) return { page, id:null };
  if (page === 'studyplan' && id !== null && !studioPathFor(id)) return {page,id:null};
  if (page === 'studio' && id !== null && !studioFor(id)) return {page,id:null};
  if (page === 'applied' && id !== null && !appliedCaseFor(id)) return {page,id:null};
  if (page === 'expertise' && id !== null && !competencyFor(id)) return {page,id:null};
  if (page === 'shortstudy' && id !== null && !Object.hasOwn(byId,id)) return {page,id:null};
  if (!['shortstudy','expertise','applied','studyplan','studio','lesson','workbench','labs','cloudlabs','transferreview'].includes(page)) id = null;
  return { page,id };
}

function routeHash({ page,id }) {
  return '#/' + page + (id === null ? '' : '/' + encodeURIComponent(id));
}

function renderRoute(route, focus) {
  renderedRoute = routeHash(route);
  renderPage(route.page, route.id, focus);
  recordStudyWorkspace(route.page,route.id);
  if (route.page === 'labs' && route.id) renderLegacyLab(route.id);
  if (route.page === 'cloudlabs' && route.id) {
    renderCloudLab(ACADEMY_PRACTICE.labs.find((lab) => lab.id === route.id));
  }
}

function navigate(page, id = null, focus = true) {
  const target = checkedRoute(page,id);
  const hash = routeHash(target);
  if (location.hash !== hash) history.pushState(null,'',hash);
  if (renderedRoute !== hash) renderRoute(target,focus);
}

function applyLocationRoute(focus) {
  let target;
  try {
    const routeParts = location.hash.startsWith('#/') ? location.hash.slice(2).split('/') : [];
    target = routeParts.length <= 2 ? checkedRoute(routeParts[0],routeParts[1] ? decodeURIComponent(routeParts[1]) : null)
      : checkedRoute('home');
  } catch { target = checkedRoute('home'); }
  const hash = routeHash(target);
  if (hash !== location.hash) history.replaceState(null,'',hash);
  if (renderedRoute !== hash) renderRoute(target,focus);
}

function startAcademyNavigation() {
  applyLocationRoute(false);
  $('.skip').addEventListener('click',(event) => {
    event.preventDefault();
    $('#main').focus();
    $('#main').scrollIntoView({block:'start'});
  });
  addEventListener('popstate',() => applyLocationRoute(true));
  addEventListener('hashchange',() => {
    if (location.hash.startsWith('#/')) applyLocationRoute(true);
  });
}

function lessonPermalink(id) {
  const link = document.createElement('a');
  link.href = routeHash(checkedRoute('lesson',id));
  link.textContent = 'Link desta aula';
  return link;
}

function openLab(id) { navigate('labs',id); }
