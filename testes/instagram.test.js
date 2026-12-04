// Critérios do #68: o modo de gravação para o Instagram. Um botão de partida arma o vídeo de uma vez
// (9:16, câmera ligada e câmera em tela cheia com o quadro no cartão); Gravar começa sempre do início
// da cena, mesmo depois do ensaio, sem apagar os rabiscos; e o botão de avançar diz o que o próximo
// toque faz. No aparelho de toque, os avisos não falam em tecla.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const pressionado = (p, sel) => p.getAttribute(sel, 'aria-pressed');
async function inserir(p, titulo, questao, modelo){
  await p.click('#bAula'); await p.click(`#segModelo [data-modelo="${modelo}"]`);
  await p.fill('#inTitulo', titulo); await p.fill('#taTexto', questao);
  await p.click('#bTextoAplicar'); await p.waitForTimeout(300);
}
const QUESTAO = 'O presidente pode sair do país por qualquer tempo sem licença?';
const AULA = JSON.stringify({ meta: { titulo: 'Ensaio', formato: '9:16' }, cenas: [
  { id: 'c1', titulo: 'Cena um', passos: [{ tipo: 'item', texto: 'Primeiro' }, { tipo: 'item', texto: 'Segundo' }] },
  { id: 'c2', titulo: 'Cena dois', passos: [{ tipo: 'item', texto: 'Terceiro' }, { tipo: 'dinamite', texto: 'Fim', cor: 'coral', segundos: 1 }] }] });
const status = p => p.textContent('#status');
const rotulo = p => p.textContent('[data-act="next"]');

test('o botão de partida arma o vídeo do Instagram num toque e some depois', async () => {
  const app = await abrir(srv.url, { largura: 412, altura: 915, toque: true });
  try {
    const p = app.pagina;
    assert.ok(await p.isVisible('#bPartida'), 'o botão de partida aparece na primeira tela');
    await p.click('#bPartida'); await p.waitForTimeout(1500);
    assert.strictEqual(await pressionado(p, '#segFormato [data-f="9:16"]'), 'true', 'fica no 9:16');
    assert.ok(await p.evaluate(() => document.body.classList.contains('cartao')), 'a câmera fica em tela cheia, com o quadro no cartão');
    assert.strictEqual(await pressionado(p, '#bCam'), 'true', 'a câmera fica ligada');
    assert.ok(!(await p.isVisible('#bPartida')), 'armado, o botão de partida sai da base');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('sem a câmera, a partida fica no 9:16 com o cartão e avisa', async () => {
  const semCamera = () => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('negado', 'NotAllowedError'); }; };
  const app = await abrir(srv.url, { largura: 412, altura: 915, toque: true, antes: semCamera });
  try {
    const p = app.pagina;
    await p.click('#bPartida'); await p.waitForTimeout(800);
    assert.strictEqual(await pressionado(p, '#segFormato [data-f="9:16"]'), 'true');
    assert.ok(await p.evaluate(() => document.body.classList.contains('cartao')));
    assert.strictEqual(await pressionado(p, '#bCam'), 'false');
    assert.ok(await p.evaluate(() => document.querySelector('#toast').classList.contains('erro')), 'o aviso de erro da câmera aparece');
  } finally { await app.fechar(); }
});

test('Gravar começa do início da cena, mesmo depois do ensaio, e os rabiscos ficam', async () => {
  const app = await abrir(srv.url, { largura: 1000, altura: 1100 });
  try {
    const p = app.pagina;
    // a questão inserida começa com ela à vista e o pavio apagado
    await inserir(p, 'CEBRASPE · 2015', QUESTAO, 'contagem');
    assert.match(await status(p), /passo 1\/2/);
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300); // o ensaio acende o pavio
    assert.match(await status(p), /passo 2\/2/);
    const k = await p.locator('#cDraw').boundingBox(); // um rabisco no quadro
    await p.mouse.move(k.x + k.width * .3, k.y + k.height * .8); await p.mouse.down();
    await p.mouse.move(k.x + k.width * .6, k.y + k.height * .82, { steps: 8 }); await p.mouse.up();
    const tinta = () => p.evaluate(() => { const c = document.querySelector('#cDraw'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 100) n++; return n; });
    const antes = await tinta(); assert.ok(antes > 100, 'o rabisco foi feito');
    await p.keyboard.press('g');
    await p.waitForFunction(() => document.body.classList.contains('gravando'), null, { timeout: 15000 });
    assert.match(await status(p), /passo 1\/2/, 'a gravação volta à questão com o pavio apagado');
    assert.ok(await tinta() > antes * .9, 'os rabiscos continuam');
    await p.waitForTimeout(1500); const baixou = p.waitForEvent('download', { timeout: 30000 }); await p.keyboard.press('g'); await baixou;
    // numa aula de arquivo, avançada até a segunda cena, a gravação volta ao passo 0 da cena atual
    await p.click('#bAula'); await p.fill('#inTitulo', ''); await p.fill('#taTexto', AULA); await p.click('#bTextoAplicar'); await p.waitForTimeout(300);
    for (let i = 0; i < 4; i++){ await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250); }
    assert.match(await status(p), /Cena 2\/2 · passo 1\/2/);
    await p.keyboard.press('g');
    await p.waitForFunction(() => document.body.classList.contains('gravando'), null, { timeout: 15000 });
    assert.match(await status(p), /Cena 2\/2 · passo 0\/2/);
    await p.waitForTimeout(1500); const baixou2 = p.waitForEvent('download', { timeout: 30000 }); await p.keyboard.press('g'); await baixou2;
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('o botão de avançar diz o que o próximo toque faz', async () => {
  const app = await abrir(srv.url, { largura: 1000, altura: 1100 });
  try {
    const p = app.pagina;
    await inserir(p, 'CEBRASPE · 2015', QUESTAO, 'contagem');
    assert.match(await rotulo(p), /Acender o pavio/);
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200);
    assert.match(await rotulo(p), /Fim da aula/);
    await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(200);
    assert.match(await rotulo(p), /Mostrar a questão/);
    await p.click('#bAula'); await p.fill('#inTitulo', ''); await p.fill('#taTexto', AULA); await p.click('#bTextoAplicar'); await p.waitForTimeout(300);
    assert.match(await rotulo(p), /Próximo passo/);
    await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200);
    assert.match(await rotulo(p), /Próxima cena/);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('no aparelho de toque, os avisos falam em tocar, não em tecla', async () => {
  const app = await abrir(srv.url, { largura: 412, altura: 915, toque: true });
  try {
    const p = app.pagina;
    await inserir(p, 'CEBRASPE · 2015', QUESTAO, 'contagem');
    const aviso = await p.textContent('#toast');
    assert.doesNotMatch(aviso, /→|[Tt]ecla/, `o aviso fala em tecla: ${aviso}`);
    assert.match(aviso, /Acender o pavio/, 'o aviso aponta para o botão');
    await p.click('[data-act="next"]'); await p.waitForTimeout(200); await p.click('[data-act="next"]'); await p.waitForTimeout(200);
    assert.doesNotMatch(await p.textContent('#toast'), /[Tt]ecla/);
  } finally { await app.fechar(); }
});
