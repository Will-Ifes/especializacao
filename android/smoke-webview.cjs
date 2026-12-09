const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

const app = 'br.com.willifes.academy';
const activity = app + '/.AcademyActivity';
const origin = 'https://academy.android.invalid/index.html';
const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8' }).trim();

async function waitFor(check, label) {
  for (let attempts = 0; attempts < 45; attempts++) {
    const result = await check();
    if (result) return result;
    await new Promise((resolve) => setTimeout(resolve,1000));
  }
  throw new Error('Tempo esgotado: ' + label);
}

async function connect() {
  const pid = await waitFor(() => {
    try { return adb('shell','pidof',app).split(' ')[0]; } catch { return null; }
  },'processo Android');
  adb('forward','tcp:9223','localabstract:webview_devtools_remote_' + pid);
  return waitFor(async () => {
    try {
      const response = await fetch('http://127.0.0.1:9223/json/list');
      return (await response.json()).some(({url}) => url.startsWith(origin));
    } catch { return false; }
  },'WebView da Academy').then(() => chromium.connectOverCDP('http://127.0.0.1:9223'));
}

async function run() {
  adb('shell','cmd','connectivity','airplane-mode','enable');
  adb('shell','am','force-stop',app);
  adb('shell','am','start','-n',activity);
  const browser = await connect();
  const page = browser.contexts()[0].pages().find((candidate) => candidate.url().startsWith(origin));
  await page.getByRole('button',{name:'Começar a estudar',exact:true}).click();
  await page.getByText(/Aula 1 de 8/).waitFor();
  await page.locator('#note').fill('Teste offline no Android');
  await page.locator('#saveNote').click();
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('frontend-pro-v1')).notes.V18START),'Teste offline no Android');
  // Exportações JSON da aplicação precisam abrir o seletor de documentos do Android.
  await page.locator('.topnav [data-page=resources]').click();
  await page.locator('#export').click();
  await waitFor(() => /mResumedActivity[^\n]*(?:documentsui|DocumentsActivity)/i.test(
    adb('shell','dumpsys','activity','activities')),'seletor de exportação');
  adb('shell','input','keyevent','4');
  await browser.close();

  adb('shell','am','force-stop',app);
  adb('shell','am','start','-n',activity);
  const reopened = await connect();
  const again = reopened.contexts()[0].pages().find((candidate) => candidate.url().startsWith(origin));
  await again.goto(origin+'#/lesson/V18START');
  const note = again.locator('#note');
  await note.waitFor();
  assert.equal(await note.inputValue(),'Teste offline no Android');
  await reopened.close();
  console.log('WebView Android offline: abertura, navegação, seletor de exportação e persistência após reabrir.');
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
