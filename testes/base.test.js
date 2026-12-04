// Critérios do #36: voltar, avançar, Câmera, Gravar e Mais ficam sempre à vista na base da tela,
// Gravar se distingue, e a câmera se ajusta num balão só.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir, salvarDaPrevia } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const TELAS = [[1280, 720], [1366, 768], [1440, 900], [1920, 1080], [390, 844], [844, 390]];
const FIXOS = ['[data-act=prev]', '[data-act=next]', '#bCam', '#bGravar', '#bMais'];

// Os seletores que não estão inteiros dentro da janela (ou estão escondidos).
const foraDaTela = (p, seletores) => p.evaluate(sels => sels.filter(s => {
  const el = document.querySelector(s); if (!el) return true;
  const r = el.getBoundingClientRect();
  return r.width === 0 || r.height === 0 || r.left < 0 || r.top < 0 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5;
}), seletores);

async function gravarPor(p, segundos){
  await p.keyboard.press('g');
  await p.waitForFunction(() => document.body.classList.contains('gravando'), null, { timeout: 15000 });
  await p.waitForTimeout(segundos * 1000);
}
async function pararGravacao(p){
  await p.keyboard.press('g'); await salvarDaPrevia(p);
}

for (const [w, h] of TELAS){
  test(`em ${w}x${h}, os botões da base ficam à vista antes e durante a gravação`, async () => {
    const app = await abrir(srv.url, { largura: w, altura: h });
    try {
      const p = app.pagina;
      assert.deepStrictEqual(await foraDaTela(p, FIXOS), [], 'antes de gravar');
      await gravarPor(p, 1.5);
      // no celular, gravando, a câmera cede o lugar ao indicador de cena (a tecla W continua)
      const durante = (w <= 900 || h <= 520) ? FIXOS.filter(s => s !== '#bCam') : FIXOS;
      assert.deepStrictEqual(await foraDaTela(p, [...durante, '#bPausar']), [], 'durante a gravação');
      await pararGravacao(p);
      assert.deepStrictEqual(app.erros, []);
    } finally { await app.fechar(); }
  });
}

test('Gravar se distingue dos outros botões, mostra o tempo e só então aparece Pausar', async () => {
  const app = await abrir(srv.url, { largura: 1366, altura: 768 });
  try {
    const p = app.pagina;
    const fundo = s => p.$eval(s, el => getComputedStyle(el).backgroundColor);
    const gravar = await fundo('#bGravar');
    for (const outro of ['#bCam', '#bMais', '[data-act=next]']) assert.notStrictEqual(gravar, await fundo(outro), `Gravar deveria ter fundo diferente de ${outro}`);
    assert.strictEqual(await p.isVisible('#bPausar'), false, 'Pausar só aparece gravando');
    await gravarPor(p, 2.2);
    assert.match(await p.textContent('#bGravar'), /00:0[1-9]/);
    assert.strictEqual(await p.isVisible('#bPausar'), true);
    await pararGravacao(p);
    assert.strictEqual(await p.isVisible('#bPausar'), false);
    assert.match(await p.textContent('#bGravar'), /Gravar/);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('o balão da câmera liga, troca para a tela cheia e escolhe o tamanho, e a escolha fica guardada', async () => {
  const app = await abrir(srv.url, { largura: 1366, altura: 768 });
  try {
    const p = app.pagina;
    await p.click('#bCam');
    assert.strictEqual(await p.isVisible('#pCam'), true, 'o botão abre o balão');
    await p.click('#bCamLiga'); await p.waitForTimeout(1200);
    assert.strictEqual(await p.getAttribute('#bCam', 'aria-pressed'), 'true', 'a câmera deveria ligar');
    await p.click('#segTam button:has-text("Grande")');
    assert.strictEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('quadro-aulas:camTam'))['16:9']), 'G');
    await p.click('#bCartao'); await p.waitForTimeout(600);
    assert.strictEqual(await p.evaluate(() => document.body.classList.contains('cartao')), true, 'em tela cheia vira o modo cartão');
    assert.strictEqual(await p.textContent('#segFormato [aria-pressed="true"]'), '9:16', 'a tela cheia leva ao 9:16');
    assert.strictEqual(await p.textContent('#rotTam'), 'Posição do quadro');
    await p.click('#bCanto'); await p.waitForTimeout(400);
    assert.strictEqual(await p.evaluate(() => document.body.classList.contains('cartao')), false);
    await p.keyboard.press('Escape');
    assert.strictEqual(await p.isVisible('#pCam'), false, 'Esc fecha o balão');
    await p.reload(); await p.waitForTimeout(600);
    if (await p.textContent('#segFormato [aria-pressed="true"]') !== '16:9') await p.keyboard.press('a'); // o tamanho é guardado por formato: volta ao 16:9
    await p.click('#bCam');
    assert.strictEqual(await p.textContent('#segTam [aria-pressed="true"]'), 'Grande', 'o tamanho deveria continuar ao reabrir');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('no celular gravando, o indicador de cena continua legível', async () => {
  const app = await abrir(srv.url, { largura: 390, altura: 844 });
  try {
    const p = app.pagina;
    await gravarPor(p, 1.5);
    const r = await p.$eval('#status', el => {
      const cs = getComputedStyle(el), c = document.createElement('canvas').getContext('2d');
      c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      // o que aparece: a largura do indicador até onde começa o primeiro botão visível depois dele
      const r = el.getBoundingClientRect();
      const depois = [...document.querySelectorAll('#bar button')].map(b => b.getBoundingClientRect()).filter(q => q.width > 0 && q.left > r.left + 1 && q.top < r.bottom && q.bottom > r.top);
      const limite = Math.min(r.right, ...depois.map(q => q.left));
      return { visivel: Math.min(el.clientWidth, limite - r.left), precisa: c.measureText('Cena 1/5').width, texto: el.textContent };
    });
    assert.match(r.texto, /^Cena 1\/5/);
    assert.ok(r.visivel >= r.precisa, `o indicador mostra ${r.visivel}px e "Cena 1/5" precisa de ${r.precisa}px`);
    await pararGravacao(p);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('Mais abre um balão no computador com o holofote, e no celular o painel traz as faixas das redes', async () => {
  let app = await abrir(srv.url, { largura: 1366, altura: 768 });
  try {
    const p = app.pagina;
    await p.click('#bMais');
    assert.strictEqual(await p.isVisible('#pMais #bSpot'), true, 'o holofote fica no balão Mais');
    const antes = await p.getAttribute('#bSpot', 'aria-pressed');
    await p.click('#bSpot');
    assert.notStrictEqual(await p.getAttribute('#bSpot', 'aria-pressed'), antes, 'o holofote deveria alternar');
    assert.strictEqual(await p.isVisible('#pMais'), true, 'a chave fica à vista para mostrar o estado (#69)');
    await p.click('#pMais [data-act="reset"]');
    assert.strictEqual(await p.isVisible('#pMais'), false, 'uma ação fecha o balão');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
  app = await abrir(srv.url, { largura: 390, altura: 844 });
  try {
    const p = app.pagina;
    await p.keyboard.press('a'); // 9:16
    assert.deepStrictEqual(await foraDaTela(p, ['#bZona']), ['#bZona'], 'na base do celular as faixas não ocupam lugar');
    await p.click('#bMais');
    assert.strictEqual(await p.isVisible('#barMais #bZona'), true, 'as faixas das redes ficam no painel Mais');
    assert.strictEqual(await p.isVisible('#barMais #bSpot'), true);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
