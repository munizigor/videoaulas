// Critérios do #88: a marca escolhida (V, F, ✓, ✗) continua ativa a cada toque, até o professor
// voltar ao traço, escolher outra ferramenta, tocar de novo na mesma marca ou apertar Esc.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

async function tocar(p, x, y){
  const r = await p.locator('#cDraw').boundingBox();
  await p.mouse.click(r.x + r.width * x, r.y + r.height * y); await p.waitForTimeout(80);
}
// Quantos pixels pintados há num quadrado em volta do ponto (frações do quadro).
const tinta = (p, x, y) => p.evaluate(([x, y]) => {
  const c = document.querySelector('#cDraw'), l = Math.round(c.width * .06);
  const d = c.getContext('2d').getImageData(Math.round(c.width * x - l / 2), Math.round(c.height * y - l / 2), l, l).data;
  let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) n++; return n;
}, [x, y]);
const apertado = (p, sel) => p.locator(sel).getAttribute('aria-pressed');
async function escolher(p, marca){ await p.click('#bCarimbo'); await p.click(`[data-stamp="${marca}"]`); }
// A marca é grande e um toque com o lápis é só um ponto: o tamanho da mancha separa os dois.
const MARCA = 150;

test('a mesma marca entra a cada toque, e a barra mostra Marcar selecionado', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await escolher(p, 'F');
    for (const x of [.2, .4, .6]){ await tocar(p, x, .7); assert.ok(await tinta(p, x, .7) > MARCA, `faltou a marca em ${x}`); }
    assert.strictEqual(await apertado(p, '#bCarimbo'), 'true');
    assert.strictEqual(await apertado(p, '#gEsp .sz[data-size="1"]'), 'false', 'o traço não pode parecer selecionado');
    assert.strictEqual((await p.locator('#bCarimbo .vf').textContent()).trim(), 'F', 'o botão deveria mostrar a marca escolhida');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

const SAIDAS = {
  'o traço': p => p.click('#gEsp .sz[data-size="1"]'),
  'uma cor': p => p.click('#gCores .sw:nth-child(2)'),
  'a borracha duas vezes': async p => { await p.click('#bEraser'); await p.click('#bEraser'); },
  'o Apontar duas vezes': async p => { await p.click('#bLaser'); await p.click('#bLaser'); },
  'a mesma marca': p => escolher(p, 'V'),
  'a tecla Esc': p => p.keyboard.press('Escape'),
};
for (const [nome, sair] of Object.entries(SAIDAS)){
  test(`tocar em ${nome} volta para o lápis`, async () => {
    const app = await abrir(srv.url);
    try {
      const p = app.pagina;
      await escolher(p, 'V'); await tocar(p, .2, .7);
      await sair(p);
      assert.strictEqual(await apertado(p, '#bCarimbo'), 'false');
      assert.strictEqual(await apertado(p, '#gEsp .sz[data-size="1"]'), 'true', 'o traço deveria voltar no mesmo tamanho');
      await tocar(p, .6, .7);
      const n = await tinta(p, .6, .7);
      assert.ok(n > 0 && n < MARCA, `o toque deveria ser um ponto do lápis, e não uma marca (${n})`);
    } finally { await app.fechar(); }
  });
}

test('no celular em pé, o traço continua na fileira com a marca escolhida', async () => {
  const app = await abrir(srv.url, { largura: 390, altura: 844, toque: true });
  try {
    const p = app.pagina;
    await escolher(p, 'V');
    assert.ok(await p.locator('#gEsp .sz[data-size="1"]').isVisible(), 'o botão Traço sumiu');
    await p.click('#gEsp .sz[data-size="1"]');
    assert.strictEqual(await apertado(p, '#gEsp .sz[data-size="1"]'), 'true', 'o primeiro toque só volta ao traço, sem mudar a espessura');
  } finally { await app.fechar(); }
});
