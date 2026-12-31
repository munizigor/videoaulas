// Critérios do #83: o quadro-branco no cartão. O cartão é liso, sem moldura de metal; a prova vira uma etiqueta
// azul; a questão sozinha sai sem o ponto e em negrito; e, no estouro, o cartão inteiro fica azul com a
// resposta em branco. Em tela cheia, o quadro-branco continua com a moldura de antes.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const AULA = { meta: { titulo: 'Branco', formato: '9:16', tema: 'quadro-branco' }, cenas: [{ id: 'q', titulo: 'PCDF · 2021', cor_titulo: 'azul', passos: [
  { tipo: 'item', texto: 'Todo bombeiro dorme bem?', cor: 'branco' }, { tipo: 'dinamite', texto: 'Resposta nos comentários', cor: 'coral', segundos: 1 }] }] };
async function carregar(p){
  await p.click('#bAula'); await p.fill('#inTitulo', ''); await p.fill('#taTexto', JSON.stringify(AULA));
  await p.click('#bTextoAplicar'); await p.waitForTimeout(300);
}
// Fração de pixels azuis e brancos numa faixa (frações do canvas) de uma camada do quadro.
const cores = (p, id, x, y, w, h) => p.evaluate(({ id, x, y, w, h }) => {
  const c = document.querySelector(id), W = c.width, H = c.height, d = c.getContext('2d').getImageData(W * x | 0, H * y | 0, W * w | 0, H * h | 0).data, n = { azul: 0, branco: 0, escuro: 0 };
  for (let i = 0; i < d.length; i += 4){ if (d[i + 3] < 200) continue; const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
    if (b > 150 && b > r + 90) n.azul++; else if (r > 235 && g > 235 && b > 235) n.branco++; else if (r < 60 && g < 60 && b < 80) n.escuro++; }
  for (const k in n) n[k] /= d.length / 4; return n;
}, { id, x, y, w, h });

test('no cartão, o quadro-branco é liso, com a prova numa etiqueta e a questão sem o ponto', async () => {
  const app = await abrir(srv.url, { largura: 600, altura: 1100 });
  try {
    const p = app.pagina;
    await carregar(p);
    const comMoldura = await cores(p, '#cBg', 0, .3, .02, .3);
    assert.ok(comMoldura.branco < .2, `em tela cheia a moldura continua: ${JSON.stringify(comMoldura)}`);
    await p.keyboard.press('d'); await p.waitForTimeout(800);
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(2500);
    const borda = await cores(p, '#cBg', .015, .3, .02, .3);
    assert.ok(borda.branco > .8, `no cartão a borda é fina e o fundo vem logo depois: ${JSON.stringify(borda)}`);
    const etiqueta = await cores(p, '#cMain', .08, .08, .2, .06);
    assert.ok(etiqueta.azul > .4, `a prova sai numa etiqueta azul cheia: ${JSON.stringify(etiqueta)}`);
    // a questão começa na margem da etiqueta: com o ponto, essa faixa teria só ele
    const margem = await cores(p, '#cMain', .064, .25, .06, .5);
    assert.ok(margem.escuro > .05, `a questão deveria começar na margem, sem o ponto: ${JSON.stringify(margem)}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('no estouro, o cartão branco fica azul com a resposta em branco, e voltar desfaz', async () => {
  const app = await abrir(srv.url, { largura: 600, altura: 1100 });
  try {
    const p = app.pagina;
    await carregar(p);
    await p.keyboard.press('d'); await p.waitForTimeout(800);
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1500);
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(3600);
    const fim = await cores(p, '#cMain', .02, .05, .96, .9);
    assert.ok(fim.azul > .7 && fim.branco > .03, `o cartão inteiro na cor da etiqueta, com o texto branco: ${JSON.stringify(fim)}`);
    await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(600);
    const volta = await cores(p, '#cMain', .02, .3, .96, .6);
    assert.ok(volta.azul < .01, `voltar um passo traz o cartão branco: ${JSON.stringify(volta)}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
