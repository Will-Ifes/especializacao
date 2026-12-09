const assert = require('node:assert/strict');
const { mkdir, readFile, writeFile } = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const original = pathToFileURL(path.join(root, 'baseline/Software_Engineering_Academy_V15.html')).href;
const release = pathToFileURL(path.join(root, 'dist/Software_Engineering_Academy_V24.html')).href;
const screenshots = path.join(root, 'dist', 'screenshots');

async function noOverflow(page) {
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  assert.equal(fits, true, 'viewport must have no horizontal scroll');
}

async function run() {
  await mkdir(screenshots, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.ACADEMY_CHROMIUM || undefined,
    args: ['--no-sandbox'],
  });
  try {
    const context = await browser.newContext({ offline: true, reducedMotion: 'reduce', acceptDownloads: true });
    const page = await context.newPage();
    const uncaught = [];
    page.on('pageerror', (error) => uncaught.push(error.message));
    page.on('dialog', (dialog) => dialog.accept());
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(original);
    await page.evaluate(() => localStorage.setItem('frontend-pro-v1', JSON.stringify({
      done: { OB01: 123 }, review: { OB01: { due: 124, streak: 2, last: 3 } },
      notes: { OB01: 'Anotação de progresso V15' }, scores: [],
      last: 'OB01', theme: 'dark',
    })));
    await page.reload();
    await page.screenshot({ path: path.join(screenshots, 'V15_desktop.png') });
    await page.locator('.topnav [data-page=resources]').click();
    const [download] = await Promise.all([
      page.waitForEvent('download'), page.locator('#export').click(),
    ]);
    const file = await download.path();

    await page.goto(release);
    await page.locator('.topnav [data-page=resources]').click();
    await page.locator('#import').setInputFiles(file);
    await page.getByText('Progresso importado', { exact: true }).waitFor();
    assert.deepEqual(await page.evaluate(() => {
      const { done, notes, review } = JSON.parse(localStorage.getItem('frontend-pro-v1'));
      return [done.OB01, notes.OB01, review.OB01.streak];
    }), [123, 'Anotação de progresso V15', 2]);
    await page.locator('.topnav [data-page=home]').click();
    await page.getByRole('heading', { name: 'Engenharia de software do código à produção' }).waitFor();
    await page.locator('#toast').waitFor({ state: 'hidden' });
    await page.screenshot({ path: path.join(screenshots, 'V23_desktop.png') });
    const audits = {};
    async function audit(name, target = page) {
      await target.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
      audits[name] = await target.evaluate(async () => (await axe.run({
        runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      })).violations.map((violation) => ({
        id: violation.id, impact: violation.impact,
        targets: violation.nodes.map((node) => node.target),
      })));
    }
    await audit('inicio-dark');
    const shortContext = await browser.newContext({
      offline:true,hasTouch:true,isMobile:true,viewport:{width:360,height:780},acceptDownloads:true,
    });
    try {
      const small = await shortContext.newPage();
      await small.goto(release);
      await small.getByRole('button',{name:'Sessão curta',exact:true}).tap();
      await small.getByRole('heading',{name:'Sessão curta',exact:true}).waitFor();
      assert.equal(await small.evaluate(() => location.hash),'#/shortstudy');
      await small.getByRole('button',{name:'Fazer previsão'}).tap();
      await small.locator('label.short-choice').first().tap();
      await small.getByRole('button',{name:'Conferir resposta'}).tap();
      await small.reload();
      await small.getByRole('button',{name:'Planejar revisão'}).waitFor();
      await small.goto(release + '#/shortstudy/V17JS05');
      await small.getByRole('button',{name:'Fazer previsão'}).tap();
      await small.getByRole('button',{name:'Conferir resposta'}).tap();
      await small.locator('#shortStatus').getByText(/Registre sua previsão/).waitFor();
      await small.locator('label.short-choice').first().tap();
      await small.getByRole('button',{name:'Conferir resposta'}).tap();
      await small.getByText('Previsão correta',{exact:true}).waitFor();
      await small.reload();
      await small.getByText('Previsão correta',{exact:true}).waitFor();
      await small.getByRole('button',{name:'Executar exemplo'}).tap();
      await small.locator('#shortStatus').getByText(/Ordem observada.*início.*fim.*microtarefa.*timer/).waitFor();
      await small.getByRole('button',{name:'Planejar revisão'}).tap();
      await small.getByRole('button',{name:'Concluir e agendar revisão'}).tap();
      await small.getByText(/Revisão agendada para/).waitFor();
      await small.reload();
      await small.getByText(/Revisão agendada para/).waitFor();
      assert.equal(await small.evaluate(() => JSON.parse(localStorage.getItem('frontend-pro-v1')).done.V17JS05),undefined);
      await noOverflow(small);
      await audit('sessao-curta-mobile',small);
      await small.goto(release+'#/masterymap');
      assert.equal(await small.locator('.path-units>li').count(),12);
      await small.getByRole('heading',{name:'Banco de dados e BI',exact:true}).waitFor();
      await small.goto(release+'#/curriculumcheck');
      await small.locator('#checkStatus').selectOption('verified');
      assert.equal(await small.locator('#checkRows li').count(),4);
      await small.locator('#checkRows [data-lesson=V17JS05]').tap();
      await small.getByRole('heading',{name:'Fontes e verificação',exact:true}).waitFor();
      await small.getByText('09/12/2026',{exact:true}).waitFor();
      await noOverflow(small);
    } finally { await shortContext.close(); }

    const learnerContext = await browser.newContext({ offline:true,acceptDownloads:true });
    const reviewerContext = await browser.newContext({ offline:true,acceptDownloads:true });
    try {
      const learner = await learnerContext.newPage();
      const reviewer = await reviewerContext.newPage();
      const start = new Date('2026-12-01T12:00:00Z');
      const after = new Date('2026-12-08T12:00:00Z');
      await learner.clock.setFixedTime(start);
      await learner.goto(release + '#/expertise/plataforma');
      await learner.locator('#challenge-initial').fill('function resolver() { return null; }');
      await learner.locator('#verify-initial').click();
      await learner.locator('#challenge-status-initial').getByText(/casos que falharam/).waitFor();
      await learner.locator('#challenge-initial').fill(`function resolver(entrada) {
        const n = entrada?.quantidade;
        const aceito = Number.isSafeInteger(n) && n >= 0 && n <= 500;
        return { aceito, quantidade: aceito ? n : null };
      }`);
      await learner.locator('#verify-initial').click();
      await learner.locator('#challenge-status-initial').getByText(/Evidência registrada/).waitFor();
      assert.equal(await learner.locator('#challenge-repeat').count(),0);
      await learner.locator('#project-problem').fill('A integração devolve valores de diferentes formatos.');
      await learner.locator('#project-decision').fill('Escolhi validar o JSON na fronteira em vez de fazer coerção.');
      await learner.locator('#project-result').fill('Testei zero, string e valor fracionário.');
      await learner.locator('#project-artifact').fill('Projeto local v1, comando npm test.');
      await learner.getByRole('button',{name:'Salvar evidência de projeto'}).click();
      await learner.locator('#projectStatus').getByText(/registrada/).waitFor();
      assert.equal(await learner.locator('#exportReview').count(),0);
      await learner.clock.setFixedTime(after);
      await learner.reload();
      await learner.locator('#challenge-repeat').fill(`function resolver(entrada) {
        const n = entrada?.segundos;
        const valido = Number.isSafeInteger(n) && n >= 1 && n <= 3600;
        return { valido, minutos: valido ? Math.ceil(n / 60) : null };
      }`);
      await learner.locator('#verify-repeat').click();
      await learner.locator('#challenge-status-repeat').getByText(/Evidência registrada/).waitFor();
      const [request] = await Promise.all([learner.waitForEvent('download'),learner.locator('#exportReview').click()]);
      await reviewer.clock.setFixedTime(after);
      await reviewer.goto(release + '#/expertreview');
      await reviewer.locator('#reviewRequest').setInputFiles(await request.path());
      await reviewer.locator('#reviewImportStatus').getByText(/carregada/).waitFor();
      await reviewer.locator('#reviewerName').fill('Pessoa Revisora de Teste');
      await reviewer.locator('#reviewFeedback').fill('Executei npm test e revi as regras de limite.');
      await reviewer.locator('#reviewVerdict').selectOption('approved');
      for (const target of await reviewer.locator('#reviewDecision input[type="checkbox"]').all()) await target.check();
      await reviewer.getByRole('button',{name:'Baixar decisão da revisão'}).click();
      await reviewer.locator('#reviewDecisionStatus').getByText(/dois códigos/).waitFor();
      await reviewer.locator('#reviewVerifyCodes').click();
      await reviewer.locator('#reviewVerifyStatus').getByText(/dois códigos passaram/).waitFor();
      const [decision] = await Promise.all([reviewer.waitForEvent('download'),reviewer.getByRole('button',{name:'Baixar decisão da revisão'}).click()]);
      await learner.locator('#importReview').setInputFiles(await decision.path());
      await learner.locator('#assessmentReviewStatus').getByText(/Pessoa Revisora de Teste.*Aprovada/).waitFor();
      await learner.goto(release + '#/expertise');
      await learner.getByText(/1 de 6 competências/).waitFor();
      const [readable] = await Promise.all([learner.waitForEvent('download'),learner.locator('#exportPortfolioMarkdown').click()]);
      assert.match(await readFile(await readable.path(),'utf8'),/Projeto revisado/);
      const [portfolio] = await Promise.all([learner.waitForEvent('download'),learner.locator('#exportPortfolio').click()]);
      const contents = JSON.parse(await readFile(await portfolio.path(),'utf8'));
      assert.equal(contents.competencies[0].review.decision,'approved');
      await learner.goto(release + '#/resources');
      const [progress] = await Promise.all([learner.waitForEvent('download'),learner.locator('#export').click()]);
      reviewer.on('dialog',(dialog) => dialog.accept());
      await reviewer.goto(release + '#/resources');
      await reviewer.locator('#import').setInputFiles(await progress.path());
      await reviewer.getByText('Progresso importado',{exact:true}).waitFor();
      await reviewer.goto(release + '#/expertise');
      await reviewer.getByText(/1 de 6 competências/).waitFor();
      await learner.goto(release + '#/expertise/plataforma');
      await learner.locator('#project-artifact').fill('Projeto local v2, comando npm test.');
      await learner.getByRole('button',{name:'Salvar evidência de projeto'}).click();
      await learner.locator('#importReview').setInputFiles(await decision.path());
      await learner.locator('#assessmentReviewStatus').getByText(/versão atual/).waitFor();
    } finally {
      await Promise.all([learnerContext.close(),reviewerContext.close()]);
    }

    const evidenceContext = await browser.newContext({ offline:true });
    try {
      const evidencePage = await evidenceContext.newPage();
      await evidencePage.goto(release);
      await evidencePage.getByRole('button',{name:'Casos reais de engenharia',exact:true}).click();
      await evidencePage.getByRole('heading',{name:'Casos reais de engenharia',exact:true}).waitFor();
      assert.equal(await evidencePage.locator('#appliedList li').count(),14);
      await evidencePage.locator('#appliedArea').selectOption('Segurança');
      assert.equal(await evidencePage.locator('#appliedList li').count(),1);
      await evidencePage.locator('#appliedArea').selectOption('Frontend');
      assert.equal(await evidencePage.locator('#appliedList li').count(),5);
      await evidencePage.getByRole('link',{name:/Vodafone Itália/}).click();
      await evidencePage.getByRole('heading',{name:'Como ligar desempenho de uma landing page a vendas?'}).waitFor();
      assert.equal(new URL(evidencePage.url()).hash,'#/applied/vodafone-performance');
      await evidencePage.getByText(/31% melhor e 8% mais vendas/).waitFor();
      assert.equal(await evidencePage.getByRole('link',{name:/teste de Web Vitals/}).getAttribute('href'),'https://web.dev/case-studies/vodafone?hl=en');
      await audit('caso-real',evidencePage);
      await evidencePage.getByRole('button',{name:'Responder ao caso de revisão'}).click();
      await evidencePage.locator('#transferAnswer').fill('Comparar a conversão de usuários reais.');
      await evidencePage.locator('#transferReveal').click();
      await evidencePage.getByRole('button',{name:'Resolvi sozinho',exact:true}).click();
      await evidencePage.getByRole('heading',{name:'Revisão com casos novos'}).waitFor();
      const reviewId = 'V17FQ01-caso-vodafone-performance';
      await evidencePage.evaluate((id) => {
        const key = 'frontend-pro-v1';
        const saved = JSON.parse(localStorage.getItem(key));
        saved.transferReview[id].due = Date.now() - 100;
        localStorage.setItem(key,JSON.stringify(saved));
      },reviewId);
      await evidencePage.reload();
      await evidencePage.locator(`button[data-transfer="${reviewId}"]`).waitFor();
      await evidencePage.goto(release + '#/lesson/V17FQ01');
      await evidencePage.getByRole('heading',{name:'Como foi aplicado em produção'}).waitFor();
      await evidencePage.getByRole('link',{name:/Vodafone Itália/}).click();
      await evidencePage.setViewportSize({width:390,height:840});
      await noOverflow(evidencePage);
      await evidencePage.setViewportSize({width:1440,height:1000});
      await evidencePage.goto(release + '#/expertise');
      await evidencePage.getByRole('heading',{name:'Evidências de especialidade em frontend'}).waitFor();
      assert.equal(await evidencePage.getByRole('button',{name:'Ver aula de apoio'}).count(),6);
      await evidencePage.locator('.topnav [data-page=home]').click();

    } finally { await evidenceContext.close(); }
    await page.locator('#main [data-page=studyplan]').click();
    await page.getByRole('heading',{name:'Mapa de estudos',exact:true}).waitFor();
    assert.equal(await page.locator('.studio-grid a').count(),9);
    await page.getByRole('link',{name:/Banco de dados e BI/}).click();
    await page.getByRole('heading',{name:'BI e reconciliação',exact:true}).waitFor();
    await page.locator('a[href="#/studio/M15DATA01"]').click();
    await page.getByRole('heading',{name:/prove a granularidade/}).waitFor();
    await page.locator('#studioCompare').click();
    await page.locator('#studioStatus').getByText(/Compare os campos/).waitFor();
    assert.deepEqual(await page.locator('#studioOutputs dd').allTextContents(),['2','60','1','30']);
    await page.locator('#studioStatus').getByText(/Campos diferentes: vendas, receita/).waitFor();
    await page.locator('#studioTest').click();
    await page.locator('#studioCases').getByText(/Falhou.*Duas etiquetas/).waitFor();
    const answer = await page.locator('#main details pre code').textContent();
    await page.locator('#studioCode').fill(answer);
    await page.locator('#studioTest').click();
    await page.locator('#studioStatus').getByText(/Todos os testes passaram/).waitFor();
    await audit('laboratorio-interativo');
    const studioURL = page.url();
    await page.reload();
    assert.equal(page.url(),studioURL);
    assert.equal(await page.locator('#studioCode').inputValue(),answer);
    await page.getByRole('button',{name:'Responder ao caso de revisão'}).click();
    await page.getByRole('heading',{name:'Caso de revisão 1'}).waitFor();
    await page.locator('#transferAnswer').fill('Preservar a identidade de cada venda.');
    await page.locator('#transferReveal').click();
    await page.getByRole('button',{name:'Resolvi sozinho',exact:true}).click();
    await page.getByRole('heading',{name:'Revisão com casos novos'}).waitFor();
    await page.locator('.topnav [data-page=resources]').click();
    const [studioBackup] = await Promise.all([
      page.waitForEvent('download'), page.locator('#export').click(),
    ]);
    const migrate = await browser.newContext({ offline: true });
    try {
      const imported = await migrate.newPage();
      imported.on('dialog',(dialog) => dialog.accept());
      await imported.goto(release + '#/resources');
      await imported.locator('#import').setInputFiles(await studioBackup.path());
      await imported.getByText('Progresso importado',{exact:true}).waitFor();
      assert.deepEqual(await imported.evaluate(() => {
        const parsed = JSON.parse(localStorage.getItem('frontend-pro-v1'));
        return [parsed.done.OB01, Boolean(parsed.studioResults.M15DATA01),
          parsed.transferReview['M15DATA01-1'].answer];
      }),[123,true,'Preservar a identidade de cada venda.']);
      await imported.goto(release + '#/studio/M15DATA01');
      assert.equal(await imported.locator('#studioCode').inputValue(),answer);
    } finally { await migrate.close(); }


    await page.goto(release + '#/studio/V18TS01');
    await page.locator('#studioTest').click();
    await page.locator('#studioDiagnostics').getByText(/Linha 5, coluna.*TS18046/).first().waitFor();
    const types = await page.locator('#main details pre code').textContent();
    await page.locator('#studioCode').fill(types);
    await page.locator('#studioTest').click();
    await page.locator('#studioStatus').getByText(/Todos os testes passaram/).waitFor();
    assert.equal(await page.locator('#studioCases li').count(),3);

    await page.goto(release + '#/studio/V18API01');
    await page.locator('#studioCompare').click();
    await page.locator('#studioStatus').getByText(/Compare os campos/).waitFor();
    const preview = page.locator('.studio-react-preview').last();
    await preview.getByRole('status').getByText('1 ordem encontrada.').waitFor();
    const order = preview.getByRole('button',{name:'Revisão de freios',exact:true});
    await order.click();
    const close = preview.getByRole('button',{name:'Fechar detalhes',exact:true});
    assert.equal(await close.evaluate((element) => document.activeElement === element),true);
    await close.press('Escape');
    assert.equal(await order.evaluate((element) => document.activeElement === element),true);
    await page.setViewportSize({width:360,height:780});
    await page.getByRole('group',{name:'Painéis do laboratório'}).getByRole('button',{name:'Prévia',exact:true}).click();
    await page.getByRole('group',{name:'Versão do resultado'}).getByRole('button',{name:'Referência',exact:true}).click();
    await page.getByRole('button',{name:'Revisão de freios',exact:true}).waitFor();
    assert.equal(await page.locator('#studioCode').isVisible(),false);
    await noOverflow(page);

    await page.setViewportSize({width:1440,height:1000});
    await page.locator('.topnav [data-page=home]').click();

    const novice = await browser.newContext({ offline: true, viewport: { width: 360, height: 780 } });
    try {
      const fresh = await novice.newPage();
      const workshopCode = () => fresh.getByRole('group',{name:'Painéis do laboratório'}).getByRole('button',{name:'Código',exact:true}).click();
      await fresh.goto(release);
      await fresh.getByRole('button', { name: 'Começar a estudar', exact: true }).click();
      await fresh.getByRole('heading', { name: 'Comece aqui: da ação do usuário ao que aparece na tela' }).waitFor();
      assert.match(await fresh.locator('.lessonbody .breadcrumb').textContent(), /Aula 1 de 8$/);
      assert.equal(await fresh.getByRole('button',{name:/Aula anterior/}).isDisabled(),true);
      assert.equal(await fresh.getByRole('button',{name:/Próxima aula/}).getAttribute('data-lesson'),'V18TS01');
      assert.equal(await fresh.getByText('Revisão opcional dos fundamentos').count(), 0);
      assert.equal(await fresh.getByText('Pratique antes de consultar', { exact: true }).count(), 0);
      const term = fresh.locator('.lessonbody p').getByRole('button', { name: 'React', exact: true }).first();
      await term.press('Enter');
      const dialog = fresh.getByRole('dialog', { name: 'React', exact: true });
      await dialog.waitFor();
      for (const heading of ['O que é','De onde surgiu','Por que importa','O que faz e para que serve','Exemplo de uso']) {
        await dialog.getByText(heading,{exact:true}).waitFor();
      }
      await fresh.screenshot({ path: path.join(screenshots, 'V23_glossario_mobile.png') });
      await fresh.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      assert.equal(await term.evaluate((button) => document.activeElement === button), true);
      await noOverflow(fresh);
      await fresh.locator('button[data-lesson=V18TS01]').last().click();
      await fresh.getByRole('heading',{ name: 'TypeScript: proteja a fronteira entre a API e a interface' }).waitFor();
      assert.match(await fresh.locator('.lessonbody .breadcrumb').textContent(), /Aula 2 de 8$/);
      await fresh.locator('.topnav [data-page=home]').click();
      await fresh.getByRole('button',{name:'Ver percurso prioritário'}).click();
      assert.equal(await fresh.locator('.critical-mark').count(),7);
      await fresh.locator('.topnav [data-page=home]').click();
      await fresh.getByRole('button',{name:'Glossário',exact:true}).click();
      await fresh.locator('#glossaryFilter').fill('condicao de corrida');
      await fresh.getByRole('button',{name:'Condição de corrida',exact:true}).click();
      await fresh.getByRole('dialog',{name:'Condição de corrida'}).getByText('Exemplo de uso').waitFor();
      await fresh.getByRole('button',{name:'Fechar',exact:true}).click();
      await fresh.locator('.topnav [data-page=home]').click();
      await fresh.getByRole('button',{name:'Continuar percurso prioritário'}).click();
      await fresh.getByRole('heading',{name:/TypeScript: proteja/}).waitFor();
      await fresh.getByRole('navigation',{name:'Etapas desta aula'}).getByRole('button',{name:'Pratique'}).click();
      await fresh.waitForFunction(() => scrollY > 0);
      const position = await fresh.evaluate(() => Math.round(scrollY));
      await fresh.locator('.topnav [data-page=home]').click();
      await fresh.getByRole('button',{name:'Continuar percurso prioritário'}).click();
      await fresh.waitForFunction((expected) => Math.abs(scrollY - expected) < 10,position);

      await fresh.getByRole('button',{name:'Abrir prática desta etapa'}).click();
      await fresh.locator('#labRun').click();
      await fresh.locator('#labSummary').getByText(/Algum caso falhou/).waitFor();
      const corrected = `function readOrders(input) {
        trace("validação", Array.isArray(input));
        if (!Array.isArray(input)) return "invalid";
        const seen = new Set();
        for (const order of input) {
          if (!order || typeof order.id !== "string" || !order.id.trim() ||
              typeof order.description !== "string" || !order.description.trim() ||
              !["aberta","em-andamento","concluida"].includes(order.status) || seen.has(order.id)) return "invalid";
          seen.add(order.id);
        }
        return input.length ? "ready" : "empty";
      }`;
      await workshopCode();
      await fresh.locator('#labCode').fill(corrected);
      await fresh.locator('#labRun').click();
      await fresh.locator('#labSummary').getByText('Todos os casos passaram.').waitFor();
      await fresh.locator('#labConsole').getByText(/validação/).waitFor();
      assert.equal(await fresh.locator('#labCases li').count(),5);
      assert.equal(new URL(fresh.url()).hash,'#/workbench/V18TS01');
      const lessonLink = release + '#/lesson/V18TS01';
      await fresh.goBack();
      await fresh.getByRole('heading',{name:/TypeScript: proteja/}).waitFor();
      assert.equal(await fresh.getByRole('link',{name:'Link desta aula'}).getAttribute('href'),'#/lesson/V18TS01');
      await fresh.goForward();
      await workshopCode();
      await fresh.locator('#labCode').waitFor();
      assert.equal(await fresh.locator('#labCode').inputValue(),corrected);
      const deep = await novice.newPage();
      await deep.goto(lessonLink);
      await deep.getByRole('heading',{name:/TypeScript: proteja/}).waitFor();
      await deep.getByRole('heading',{name:'Roteiro deste exercício'}).waitFor();
      await deep.getByRole('button',{name:'Caso de revisão 1',exact:true}).click();
      await deep.getByText(/priceInCents/).waitFor();
      await deep.locator('#transferReveal').click();
      await deep.locator('#transferFeedback').getByText(/Escreva sua hipótese/).waitFor();
      await deep.locator('#transferAnswer').fill('Valido o preço em centavos em execução.');
      await deep.locator('#transferReveal').click();
      await deep.locator('#transferFeedback').getByText(/Receba os dados/).waitFor();
      await deep.getByRole('button',{name:'Resolvi sozinho',exact:true}).click();
      await deep.getByRole('heading',{name:'Revisão com casos novos'}).waitFor();
      const card = await deep.evaluate(()=>JSON.parse(localStorage.getItem('frontend-pro-v1')).transferReview['V18TS01-1']);
      assert.equal(card.streak,1);
      assert.equal(card.answer,'Valido o preço em centavos em execução.');
      await deep.close();
      await fresh.reload();
      await workshopCode();
      await fresh.locator('#labCode').waitFor();
      await workshopCode();
      await fresh.locator('#labCode').fill('// rascunho sobrevivente');
      await fresh.getByRole('button',{name:'Voltar à aula',exact:true}).click();
      await fresh.getByRole('button',{name:'Abrir prática desta etapa'}).click();
      assert.equal(await fresh.locator('#labCode').inputValue(),'// rascunho sobrevivente');
      await workshopCode();
      await fresh.locator('details').filter({hasText:'Exemplo resolvido'}).locator('summary').click();
      await fresh.locator('#labRunWorked').click();
      await fresh.locator('#labSummary').getByText(/Exemplo resolvido: todos os casos passaram/).waitFor();
      assert.equal(await fresh.locator('#labCode').inputValue(),'// rascunho sobrevivente');

      await fresh.locator('.topnav [data-page=home]').click();
      await fresh.locator('#main [data-lesson=V16MCP01]').click();
      await fresh.locator('.topnav [data-page=home]').click();
      assert.equal(await fresh.getByRole('link',{name:'Continuar laboratório'}).getAttribute('href'),'#/workbench/V18TS01');
      await fresh.reload();
      assert.equal(await fresh.getByRole('link',{name:'Continuar laboratório'}).getAttribute('href'),'#/workbench/V18TS01');
      await fresh.getByRole('button',{name:'Ver percurso prioritário'}).click();
      await fresh.getByText('Testes passaram',{exact:true}).waitFor();
      await fresh.getByRole('button',{name:'Abrir bancada de código'}).click();
      await workshopCode();
      await fresh.locator('#labCode').fill('console.log("teste livre"); equal(2 + 2, 4, "soma");');
      await fresh.locator('#labRun').click();
      await fresh.locator('#labSummary').getByText(/Verificações: 1/).waitFor();
      await workshopCode();
      await fresh.locator('#labCode').fill('const request = await fetch("https://example.test/").catch(() => null); equal(request, null, "rede bloqueada");');
      await fresh.locator('#labRun').click();
      await fresh.locator('#labSummary').getByText(/Verificações: 1/).waitFor();
      await workshopCode();
      await fresh.locator('#labCode').fill('equal(NaN, null, "tipo do valor");');
      await fresh.locator('#labRun').click();
      await fresh.locator('#labConsole').getByText(/esperado null, recebido NaN/).waitFor();
      await workshopCode();
      await fresh.locator('#labCode').fill('while (true) {}');
      await fresh.locator('#labRun').click();
      await fresh.locator('#labConsole').getByText(/tempo de execução foi excedido/).waitFor({timeout:7500});
      await workshopCode();
      await fresh.locator('#benchHTML').fill('<h1>Prévia editada</h1><script>document.body.textContent="injetado"</script>');
      await fresh.locator('#benchPreview').click();
      const preview = fresh.frameLocator('.bench-preview iframe');
      await preview.getByRole('heading',{name:'Prévia editada'}).waitFor();
      assert.equal(await preview.locator('script').count(),0);
      await workshopCode();
      await fresh.locator('#benchCSS').fill('h1 { color: teal; }');
      await fresh.reload();
      assert.match(await fresh.locator('#benchHTML').inputValue(),/Prévia editada/);
      assert.equal(await fresh.locator('#benchCSS').inputValue(),'h1 { color: teal; }');
      assert.equal(await fresh.locator('#labCode').inputValue(),'while (true) {}');

      await fresh.locator('.topnav [data-page=resources]').click();
      const [v20Download] = await Promise.all([
        fresh.waitForEvent('download'), fresh.locator('#export').click(),
      ]);
      const restoredContext = await browser.newContext({ offline: true });
      try {
        const restored = await restoredContext.newPage();
        restored.on('dialog', (dialog) => dialog.accept());
        await restored.goto(release + '#/resources');
        await restored.locator('#import').setInputFiles(await v20Download.path());
        await restored.getByText('Progresso importado', { exact: true }).waitFor();
        assert.deepEqual(await restored.evaluate(() => {
          const { benchDrafts, transferReview } = JSON.parse(localStorage.getItem('frontend-pro-v1'));
          return [benchDrafts.V18TS01.js, benchDrafts.free.css, transferReview['V18TS01-1'].streak];
        }), ['// rascunho sobrevivente', 'h1 { color: teal; }', 1]);
      } finally { await restoredContext.close(); }
      await noOverflow(fresh);

    } finally { await novice.close(); }

    await page.locator('#main [data-page=frontendpath]').click();
    await page.getByRole('heading', { name: 'Especialização Frontend', exact: true }).waitFor();
    const unitTitles = await page.locator('.path-units summary strong').allTextContents();
    assert.equal(unitTitles[0], 'JavaScript: linguagem e runtime');
    assert.ok(unitTitles.includes('Angular e RxJS'));
    assert.ok(unitTitles.includes('Next.js'));
    await page.locator('.path-units [data-lesson=V17JS01]').click();
    await page.getByRole('heading', { name: 'Versão, prática e defesa' }).waitFor();
    await page.locator('.topnav [data-page=home]').click();
    await page.locator('#main [data-page=cloudpath]').click();
    await page.getByRole('heading', { name: 'Especialização Cloud Engineering', exact: true }).waitFor();
    await page.locator('#main [data-page=cloudreview]').click();
    await page.getByRole('heading', { name: 'Revisão espaçada', exact: true }).waitFor();
    await page.locator('.topnav [data-page=home]').click();
    await page.locator('#main [data-page=cloudlabs]').click();
    assert.equal(await page.locator('.path-units [data-cloud-lab]').count(), 15);
    await page.locator('[data-cloud-lab=CL10]').click();
    await page.locator('#cloudSimulator [name=mode]').selectOption('flexible');
    await page.locator('#cloudSimulator button[type=submit]').click();
    await page.locator('#cloudSimulator [role=status]').getByText(/Loop/).waitFor();
    await page.locator('#cloudSimulator [name=mode]').selectOption('strict');
    await page.locator('#cloudSimulator [name=tls]').uncheck();
    await page.locator('#cloudSimulator button[type=submit]').click();
    await page.locator('#cloudSimulator [role=status]').getByText(/Certificado/).waitFor();
    await audit('lab-cloud');
    await page.screenshot({ path: path.join(screenshots, 'V23_cloud_lab.png') });
    await page.locator('[data-cloud-lab=CL11]').click();
    await page.locator('#cloudSimulator [role=status]').getByText(/Excede/).waitFor();
    await page.locator('#cloudSimulator [name=replicas]').fill('5');
    await page.locator('#cloudSimulator button[type=submit]').click();
    await page.locator('#cloudSimulator [role=status]').getByText(/Cabe/).waitFor();
    await page.locator('[data-cloud-lab=CL15]').click();
    await page.locator('#cloudSimulator [name=fixed]').fill('10');
    await page.locator('#cloudSimulator button[type=submit]').click();
    await page.locator('#cloudSimulator [role=status]').getByText(/Total simplificado: 10/).waitFor();
    await page.locator('.topnav [data-page=home]').click();

    await page.locator('#main [data-page=diagnostic]').click();
    await page.locator('#diagnosticPath').selectOption('1');
    await page.locator('#diagnosticForm input[value="1"]').check();
    await page.locator('#diagnosticForm [type=submit]').click();
    await page.locator('#diagnosticResult [data-lesson=V16MCP01]').waitFor();
    await page.locator('#diagnosticForm input[value="0"]').check();
    await page.locator('#diagnosticForm [type=submit]').click();
    await page.locator('#diagnosticResult [data-lesson=V16MCP02]').waitFor();
    await audit('diagnostico-dark');

    for (const width of [360, 390, 768, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.locator('.topnav [data-page=home]').click();
      await noOverflow(page);
      if (width === 390) await page.screenshot({ path: path.join(screenshots, 'V23_mobile.png') });
      await page.locator('.topnav [data-page=catalog]').click();
      await page.locator('#catalogSearch').fill('observabilidade angular');
      await page.getByRole('button', { name: 'Prática técnica Angular: observabilidade do erro ao diagnóstico', exact: true }).last().waitFor();
      await noOverflow(page);
      await page.locator('#catalogSchool').selectOption('Frontend');
      await page.locator('#catalogLevel').selectOption('intermediate');
      await page.locator('#catalogResults [data-lesson=V16NG02]').click();
      await page.getByRole('heading', { name: 'Prática técnica Angular: observabilidade do erro ao diagnóstico', exact: true }).waitFor();
      await noOverflow(page);
    }
    await audit('aula-dark');
    await page.screenshot({ path: path.join(screenshots, 'V23_aula_desktop.png') });
    await page.locator('#themeBtn').click();
    await audit('aula-light');
    await page.locator('#themeBtn').click();
    await page.locator('#compareRecall').click();
    await page.getByText('Escreva uma hipótese ou escolha consultar sem responder.', { exact: true }).waitFor();
    assert.equal(await page.locator('#firstRecall').evaluate((element) => document.activeElement === element), true);
    await page.locator('#firstRecall').fill('Medir atraso de ponta a ponta');
    await page.locator('#compareRecall').click();
    await page.locator('#recallStatus').getByText(/Peça latência/).waitFor();
    await page.locator('#readingMode').click();
    assert.equal(await page.locator('#readingMode').getAttribute('aria-pressed'), 'true');
    await page.locator('.lesson-index summary').press('Enter');
    await page.locator('.lesson-index').getByRole('link', { name: 'Pratique antes de consultar' }).press('Enter');
    assert.match(await page.evaluate(() => document.activeElement.textContent), /Pratique antes/);
    await page.locator('.topnav [data-page=home]').click();
    await page.locator('#main [data-page=labs]').click();
    await page.locator('#main [data-lab=operators]').click();
    await page.locator('#labPageHost').waitFor();
    await noOverflow(page);
    await page.setViewportSize({ width: 390, height: 840 });
    await page.locator('#menuBtn').press('Enter');
    assert.equal(await page.locator('#menuBtn').getAttribute('aria-expanded'), 'true');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#menuBtn').getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('#menuBtn').evaluate((element) => document.activeElement === element), true);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('.topnav [data-page=catalog]').click();
    const searchMetrics = await page.locator('#catalogSearch').evaluate((field) => {
      const queries = ['mcp', 'scrum', 'angular', 'cache', 'postgresql', 'observabilidade angular'];
      const results = [];
      for (let round = 0; round < 3; round++) {
        for (const query of queries) {
          const start = performance.now();
          field.value = query;
          field.dispatchEvent(new Event('input', { bubbles: true }));
          results.push(performance.now() - start);
        }
      }
      results.sort((a, b) => a - b);
      return { samples: results.length, p50Ms: results[Math.ceil(results.length * 0.5) - 1],
        p95Ms: results[Math.ceil(results.length * 0.95) - 1] };
    });
    await writeFile(path.join(root, 'dist', 'Busca_V24.json'), JSON.stringify(searchMetrics, null, 2) + '\n');
    assert.deepEqual(uncaught, []);
    await writeFile(path.join(root, 'dist', 'Axe_V24.json'), JSON.stringify(audits, null, 2) + '\n');
    assert.deepEqual(Object.values(audits).flat(), [], JSON.stringify(audits));
    console.log('Chromium offline: 5 larguras, busca, filtros, backup exportado pela V15, estudo, teclado e laboratório.');
  } finally {
    await browser.close();
  }
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
