// Critérios do #99: ◀ e ▶ vão para os lados do quadro quando cabem, para baixo dele quando sobra
// altura, e ficam na base quando não há espaço. Nunca cobrem o quadro.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());
const EM_PE = { largura: 412, altura: 884, toque: true }, DEITADO = { largura: 915, altura: 412, toque: true };
const formato = async (p, f) => { await p.click(`[data-act="formato"][data-f="${f}"]`); await p.waitForTimeout(500); };
// Onde estão as setas, pelo que se vê: ao lado, abaixo, na base ou por cima do quadro.
const onde = p => p.evaluate(() => {
  const q = document.querySelector('#stage').getBoundingClientRect(), base = document.querySelector('#bar').getBoundingClientRect();
  const r = [...document.querySelectorAll('[data-act="prev"], #bAvancar')].map(b => b.getBoundingClientRect());
  if (r.some(b => !b.width || !b.height)) return 'escondidas';
  if (r.some(b => b.left < q.right - 1 && b.right > q.left + 1 && b.top < q.bottom - 1 && b.bottom > q.top + 1)) return 'por cima do quadro';
  if (r.every(b => b.top >= base.top - 1)) return base.height ? 'na base' : 'escondidas';
  if (r.some(b => b.left < -1 || b.right > innerWidth + 1 || b.bottom > base.top + 1)) return 'fora do lugar';
  if (r[0].right <= q.left + 1 && r[1].left >= q.right - 1) return 'aos lados';
  return r.every(b => b.top >= q.bottom - 1) ? 'abaixo' : 'em outro lugar';
});
const rotulo = p => p.locator('#rotAvancar').isVisible();
const passo = p => p.evaluate(() => document.querySelector('#status').textContent);

test('no celular, as setas vão para onde há espaço, e continuam avançando e voltando', async () => {
  const app = await abrir(srv.url, EM_PE);
  try {
    const p = app.pagina;
    await formato(p, '9:16'); assert.strictEqual(await onde(p), 'na base');
    await formato(p, '16:9'); assert.strictEqual(await onde(p), 'abaixo'); assert.ok(await rotulo(p));
    const antes = await passo(p);
    await p.click('#bAvancar'); await p.waitForTimeout(400); assert.notStrictEqual(await passo(p), antes);
    await p.click('[data-act="prev"]'); await p.waitForTimeout(400); assert.strictEqual(await passo(p), antes);
    await p.setViewportSize({ width: DEITADO.largura, height: DEITADO.altura }); await p.waitForTimeout(600);
    for (const f of ['9:16', '16:9']){ await formato(p, f); assert.strictEqual(await onde(p), 'aos lados', f); assert.ok(await rotulo(p), `sem rótulo no ${f}`); }
    await p.setViewportSize({ width: EM_PE.largura, height: EM_PE.altura }); await formato(p, '9:16');
    assert.strictEqual(await onde(p), 'na base', 'ao voltar, deveriam voltar para a base');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('com o roteiro encolhendo o quadro e durante a gravação, as setas ficam aos lados', async () => {
  const app = await abrir(srv.url, EM_PE);
  try {
    const p = app.pagina;
    const aula = { meta: { titulo: 'Com fala', formato: '9:16' }, cenas: [{ titulo: 'A', fala: 'Fala comprida. '.repeat(60), passos: [{ tipo: 'item', texto: 'um' }, { tipo: 'item', texto: 'dois' }] }] };
    await p.click('#bAula'); await p.click('#pAula [data-act="export"]'); await p.fill('#taJson', JSON.stringify(aula)); await p.click('[data-act="jsonApply"]');
    await p.waitForTimeout(300); await p.keyboard.press('o'); await p.waitForTimeout(800);
    assert.ok(await p.locator('#roteiro').isVisible(), 'o roteiro deveria estar aberto');
    assert.strictEqual(await onde(p), 'aos lados');
    assert.ok(await p.evaluate(() => { const r = document.querySelector('#rotAvancar').getBoundingClientRect(), b = document.querySelector('#bAvancar').getBoundingClientRect(); return r.left >= b.left && r.right <= b.right; }), 'o texto da seta está cortado');
    await p.click('#bGravar'); await p.waitForFunction(() => document.body.classList.contains('gravando'), null, { timeout: 15000 });
    await p.waitForTimeout(400);
    assert.strictEqual(await onde(p), 'aos lados'); assert.ok(await rotulo(p), 'gravando, o rótulo deveria continuar');
    await p.click('#bAvancar'); await p.waitForTimeout(400);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('na tela limpa as setas somem com a base, e voltam ao sair', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await formato(p, '9:16'); assert.strictEqual(await onde(p), 'aos lados');
    await p.keyboard.press('h'); await p.waitForTimeout(500); assert.strictEqual(await onde(p), 'escondidas');
    await p.keyboard.press('h'); await p.waitForTimeout(500); assert.strictEqual(await onde(p), 'aos lados');
  } finally { await app.fechar(); }
});
