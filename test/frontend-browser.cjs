const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '../dist/painel-react');
async function run() {
  const server = createServer(async (request, response) => {
    const pathname = new URL(request.url, 'http://127.0.0.1').pathname;
    const file = pathname === '/' ? 'index.html' : pathname.slice(1);
    if (!/^index\.html$|^assets\/[\w.-]+\.(js|css)$/.test(file)) return response.writeHead(404).end();
    try {
      const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css' };
      response.setHeader('content-type',types[path.extname(file)] + '; charset=utf-8');
      response.end(await readFile(path.join(root,file)));
    } catch { response.writeHead(404).end(); }
  });
  await new Promise((resolve,reject) => { server.once('error',reject); server.listen(0,'127.0.0.1',resolve); });
  let browser;
  try {
    browser = await chromium.launch({executablePath:process.env.ACADEMY_CHROMIUM || undefined,args:['--no-sandbox']});
    const page = await browser.newPage({viewport:{width:360,height:850}});
    await page.goto('http://127.0.0.1:' + server.address().port + '/');
    const scenario = page.getByRole('combobox',{name:'Cenário'});
    const status = page.getByRole('combobox',{name:'Status'});
    const search = page.getByRole('button',{name:'Buscar ordens',exact:true});
    await search.click();
    const first = page.getByRole('button',{name:'Troca de filtro de óleo'});
    await first.waitFor();
    await first.press('Enter');
    await page.getByRole('dialog',{name:'Troca de filtro de óleo'}).waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await first.evaluate((button) => document.activeElement === button),true);
    await scenario.selectOption('race');
    await status.selectOption('aberta');
    await search.click();
    await status.selectOption('em-andamento');
    await search.click();
    await page.getByRole('button',{name:'Inspeção do sistema de freios'}).waitFor();
    await page.getByText('Depuração das requisições').click();
    await page.locator('details li').getByText(/Resposta antiga/).waitFor();
    assert.equal(await first.count(),0);
    await scenario.selectOption('invalid');
    await search.click();
    await page.getByRole('alert').getByText(/Ordem inválida/).waitFor();
    await scenario.selectOption('unauthorized');
    await search.click();
    await page.getByRole('alert').getByText(/Entre novamente/).waitFor();
    await scenario.selectOption('forbidden');
    await search.click();
    await page.getByRole('alert').getByText(/não tem acesso/).waitFor();
    await scenario.selectOption('unavailable');
    await search.click();
    await page.getByRole('alert').getByText(/temporariamente/).waitFor();
    await page.getByRole('button',{name:'Tentar novamente'}).click();
    await page.getByRole('button',{name:'Inspeção do sistema de freios'}).waitFor();
    await scenario.selectOption('volume');
    await search.click();
    await page.getByText(/Mostrando 25 de/).waitFor();
    assert.equal(await page.locator('section ul li').count(),25);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    console.log('Painel React verificado: teclado e foco, corrida, erros, retry e limite visual.');
  } finally {
    if (browser) await browser.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
