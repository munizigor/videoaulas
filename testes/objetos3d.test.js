// Critérios do #55: no cartão, a contagem mostra a imagem realista do TNT (arte/) e o cronômetro de fiscal
// modelado no three.js, na tela e na gravação (os dois saem do cDin); sem a imagem ou sem o three.js, a
// contagem volta ao desenho 2D sem erro; e o service worker guarda os dois na instalação, para funcionar sem rede.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { servir, abrir } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const AULA = tema => JSON.stringify({ meta: { titulo: 'Teste', formato: '9:16', tema }, cenas: [{ id: 'c1', titulo: 'CEBRASPE · 2015', passos: [
  { tipo: 'item', texto: 'O presidente pode sair do país por qualquer tempo sem licença?' },
  { tipo: 'dinamite', texto: 'Resposta nos comentários', cor: 'coral', segundos: 3 }] }] });

async function carregar(p, tema){
  await p.click('#bAula'); await p.fill('#inTitulo', ''); await p.fill('#taTexto', AULA(tema));
  await p.click('#bTextoAplicar'); await p.waitForTimeout(300);
  if (!(await p.evaluate(() => document.body.classList.contains('cartao')))){ await p.keyboard.press('d'); await p.waitForTimeout(800); }
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1500); // a questão; a cena com dinamite já pede o three.js
}
// O objeto da contagem no cDin: pixels vermelhos do TNT e pixels na cor de destaque (o setor do cronômetro).
const objeto = p => p.evaluate(() => {
  const c = document.querySelector('#cDin'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = { tnt: 0, ambar: 0 };
  for (let i = 0; i < d.length; i += 4){ const [r, g, b, a] = [d[i], d[i + 1], d[i + 2], d[i + 3]]; if (a < 200) continue;
    if (r > 120 && g < 80 && b < 60) n.tnt++; else if (r > 190 && g > 110 && g < 185 && b < 70) n.ambar++; }
  return n;
});
const modo = p => p.evaluate(() => document.body.dataset.contagem || '');

test('o TNT da contagem sai com a imagem realista, e o cronômetro de fiscal em 3D', async () => {
  const app = await abrir(srv.url, { largura: 600, altura: 1100 });
  try {
    const p = app.pagina, vistos = {};
    for (const tema of ['quadro-negro', 'folha-de-prova']){
      await carregar(p, tema);
      await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1200); // acende a contagem
      vistos[tema] = { modo: await modo(p), ...(await objeto(p)) };
      await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(200);
    }
    const txt = JSON.stringify(vistos);
    assert.strictEqual(vistos['quadro-negro'].modo, 'foto', `o TNT deveria sair com a imagem: ${txt}`);
    assert.ok(vistos['quadro-negro'].tnt > 1500, `o TNT aparece no cDin: ${txt}`);
    assert.strictEqual(vistos['folha-de-prova'].modo, '3d', `o cronômetro deveria sair em 3D: ${txt}`);
    assert.ok(vistos['folha-de-prova'].ambar > 300, `o setor do cronômetro em 3D anda na cor de destaque: ${txt}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('sem a imagem do TNT e sem o three.js, a contagem sai no desenho 2D, sem erro', async () => {
  const app = await abrir(srv.url, { largura: 600, altura: 1100, preparar: pg => pg.context().route(/three@|arte\//, r => r.abort()) });
  try {
    const p = app.pagina;
    await carregar(p, 'quadro-negro');
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1200);
    assert.strictEqual(await modo(p), '2d');
    assert.ok((await objeto(p)).tnt > 1500, 'o TNT em 2D aparece no cDin');
    await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(200);
    await carregar(p, 'folha-de-prova');
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1200);
    assert.strictEqual(await modo(p), '2d');
    assert.ok((await objeto(p)).ambar > 300, 'o cronômetro em 2D aparece no cDin');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('o service worker guarda na instalação a mesma versão do three.js que o app carrega', () => {
  const raiz = path.join(__dirname, '..'), html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(raiz, 'sw.js'), 'utf8');
  const url = html.match(/const THREE_URL = '([^']+)'/)[1], base = url.replace(/three\.module\.js$/, '');
  assert.ok(sw.includes(url), `o sw.js deveria guardar ${url}`);
  assert.ok(sw.includes(base + 'three.core.js'), 'o sw.js deveria guardar também o three.core.js, que o módulo importa');
});

test('o service worker guarda na instalação as imagens do TNT e da corda, que existem no repositório', () => {
  const raiz = path.join(__dirname, '..'), sw = fs.readFileSync(path.join(raiz, 'sw.js'), 'utf8');
  for (const f of ['arte/dinamite.webp', 'arte/corda.webp']){ assert.ok(sw.includes(`'./${f}'`), `o sw.js deveria guardar ${f}`); assert.ok(fs.existsSync(path.join(raiz, f)), `falta ${f}`); }
});
