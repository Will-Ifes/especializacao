function glossaryKey(value) {
  return normalizeSearch(value.trim()).replace(/\s+/g, ' ');
}

let glossaryIndex;
const glossaryText = new WeakSet();

function termIndex() {
  if (glossaryIndex) return glossaryIndex;
  const names = new Map();
  const aliases = [];
  ACADEMY_GLOSSARY.forEach((entry, index) => {
    for (const term of [entry.term, ...entry.aliases]) {
      names.set(glossaryKey(term), index);
      aliases.push(term);
    }
  });
  const alternatives = aliases.sort((a, b) => b.length - a.length)
    .map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'));
  const pattern = new RegExp('(?<![\\p{L}\\p{N}_])(?:' + alternatives.join('|') + ')(?![\\p{L}\\p{N}_])', 'giu');
  glossaryIndex = { names, pattern };
  return glossaryIndex;
}

function glossaryButton(label, index) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'term-link';
  button.dataset.term = String(index);
  button.setAttribute('aria-haspopup', 'dialog');
  button.textContent = label;
  return button;
}

function annotateTechnicalTerms(root) {
  if (!root || active === 'glossary') return;
  const { names, pattern } = termIndex();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const targets = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const parent = node.parentElement;
    if (glossaryText.has(node) || !node.data.trim() ||
        parent.closest('button,a,select,textarea,label,summary,input,pre,script,style,dialog,#studioOutputs dd,[aria-hidden],h1,h2,h3,h4,h5,h6') ||
        !parent.closest('p,li,td,dd,blockquote,legend,.answer')) continue;
    targets.push(node);
  }
  for (const node of targets) {
    glossaryText.add(node);
    pattern.lastIndex = 0;
    let position = 0;
    let fragment;
    for (const match of node.data.matchAll(pattern)) {
      const index = names.get(glossaryKey(match[0]));
      if (index == null) continue;
      fragment ??= document.createDocumentFragment();
      const prefix = document.createTextNode(node.data.slice(position, match.index));
      glossaryText.add(prefix);
      fragment.append(prefix, glossaryButton(match[0], index));
      position = match.index + match[0].length;
    }
    if (!fragment) continue;
    const tail = document.createTextNode(node.data.slice(position));
    glossaryText.add(tail);
    fragment.append(tail);
    node.replaceWith(fragment);
  }
}

function addLessonTerms(lesson, article) {
  const { names, pattern } = termIndex();
  const example = article.querySelector('pre');
  const explicit = (lesson.terms ?? []).map((term) => names.get(glossaryKey(term)));
  const matched = [...(lesson.title + '\n' + lesson.code).matchAll(pattern)]
    .map((match) => names.get(glossaryKey(match[0])));
  const related = [...new Set([...explicit, ...matched])].filter((id) => id != null);
  if (!related.length) return;
  const terms = document.createElement('details');
  terms.className = 'lesson-terms';
  const label = document.createElement('summary');
  label.textContent = 'Termos técnicos do título e do exemplo';
  const controls = document.createElement('div');
  controls.className = 'row';
  controls.append(...related.map((index) => glossaryButton(ACADEMY_GLOSSARY[index].term, index)));
  terms.append(label, controls);
  (example ?? article.querySelector('.lessonhead')).after(terms);
}

function openGlossaryEntry(index) {
  const entry = ACADEMY_GLOSSARY[index];
  if (!entry) return;
  let dialog = $('#termDialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'termDialog';
    dialog.className = 'term-dialog';
    dialog.setAttribute('aria-labelledby', 'termTitle');
    document.body.append(dialog);
  }
  const fields = [
    ['O que é', entry.definition], ['De onde surgiu', entry.origin],
    ['Por que importa', entry.importance], ['O que faz e para que serve', entry.usage],
    ['Exemplo de uso', entry.example],
  ];
  dialog.innerHTML = `<div class="term-dialog-heading"><h2 id="termTitle">${esc(entry.term)}</h2>
    <form method="dialog"><button autofocus>Fechar</button></form></div>
    <dl>${fields.map(([label, detail]) => `<dt>${label}</dt><dd>${esc(detail)}</dd>`).join('')}</dl>`;
  if (!dialog.open) dialog.showModal();
}

function renderGlossary() {
  $('#main').innerHTML = `<section class="study-hero"><h1>Glossário técnico</h1>
    <p>Consulte a definição, a origem, a função e um exemplo de uso. Nas aulas, os termos cadastrados também aparecem sublinhados.</p>
  </section><section class="section"><label for="glossaryFilter">Buscar termo</label>
    <input type="search" id="glossaryFilter" placeholder="Ex.: React, CORS, virtualização">
    <p id="glossaryCount" role="status"></p><div class="term-directory" id="glossaryList"></div>
  </section>`;
  const field = $('#glossaryFilter');
  const render = () => {
    const query = glossaryKey(field.value);
    const entries = ACADEMY_GLOSSARY.map((entry, index) => ({ entry, index }))
      .filter(({ entry }) => [entry.term, ...entry.aliases].some((name) => glossaryKey(name).includes(query)))
      .sort((a, b) => a.entry.term.localeCompare(b.entry.term, 'pt-BR'));
    $('#glossaryCount').textContent = `${entries.length} termos encontrados`;
    $('#glossaryList').replaceChildren(...entries.map(({ entry, index }) => glossaryButton(entry.term, index)));
  };
  field.addEventListener('input', render);
  render();
}

function enableContextualGlossary() {
  const main = $('#main');
  let scheduled = false;
  const queue = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      annotateTechnicalTerms(main);
    });
  };
  new MutationObserver(queue).observe(main, { childList: true, subtree: true, characterData: true });
  queue();
  document.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-term]');
    if (button) openGlossaryEntry(Number(button.dataset.term));
  });
}
