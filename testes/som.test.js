// Critérios do #86: o risco do giz começa desligado, tem chave própria no Mais, e desligá-lo não
// cala o resto dos sons do quadro.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

// Escuta o que o quadro manda para a gravação: o volume geral dos sons (um GainNode) é o único que se
// liga ao destino da gravação desse jeito; o microfone e o som do vídeo entram por fontes próprias.
const ESCUTA = `const ligar = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function(destino, ...resto){
    if (this instanceof GainNode && destino instanceof MediaStreamAudioDestinationNode){
      window.__escuta = this.context.createAnalyser(); window.__escuta.fftSize = 2048; ligar.call(this, window.__escuta);
    }
    return ligar.call(this, destino, ...resto);
  };`;
// Pico desses sons enquanto a ação roda.
async function pico(p, acao, ms = 700){
  await p.evaluate(() => {
    const a = window.__escuta, d = new Float32Array(a.fftSize); window.__pico = 0;
    window.__medir = setInterval(() => { a.getFloatTimeDomainData(d); for (const v of d) window.__pico = Math.max(window.__pico, Math.abs(v)); }, 20);
  });
  await acao();
  await p.waitForTimeout(ms);
  return p.evaluate(() => { clearInterval(window.__medir); return window.__pico; });
}
// Risca devagar, para o som da caneta durar o bastante para ser medido.
async function riscar(p, y){
  const r = await p.locator('#cDraw').boundingBox();
  await p.mouse.move(r.x + r.width * .2, r.y + r.height * y); await p.mouse.down();
  for (let i = 1; i <= 20; i++){ await p.mouse.move(r.x + r.width * (.2 + .03 * i), r.y + r.height * y); await p.waitForTimeout(30); }
  await p.mouse.up();
}
const chave = p => p.locator('#bGiz').getAttribute('aria-pressed');
async function tocarNaChave(p){ await p.click('#bMais'); await p.click('#bGiz'); await p.keyboard.press('Escape'); }
// Espera o som anterior (o apagador da troca de cena) terminar.
const silenciar = p => p.waitForTimeout(1500);

test('o giz começa mudo, liga pela chave do Mais e a escolha fica guardada', async () => {
  const app = await abrir(srv.url, { antes: ESCUTA });
  try {
    const p = app.pagina;
    assert.strictEqual(await chave(p), 'false', 'a chave do giz deveria começar desligada');
    await p.keyboard.press('ArrowRight'); await silenciar(p); // cria o áudio e deixa o passo terminar
    assert.ok(await pico(p, () => p.keyboard.press('ArrowRight')) < .001, 'o quadro escreveu com som');
    await silenciar(p);
    assert.ok(await pico(p, () => riscar(p, .7)) < .001, 'a caneta riscou com som');

    await tocarNaChave(p);
    assert.strictEqual(await chave(p), 'true');
    await silenciar(p);
    assert.ok(await pico(p, () => riscar(p, .8)) > .002, 'com a chave ligada, a caneta deveria fazer som');

    await p.reload(); await p.waitForFunction(() => document.querySelector('#status').textContent.length > 0);
    assert.strictEqual(await chave(p), 'true', 'a escolha deveria ficar guardada no aparelho');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('com o giz mudo, o apagador, o pavio e o estouro continuam tocando', async () => {
  const app = await abrir(srv.url, { antes: ESCUTA });
  try {
    const p = app.pagina;
    const aula = { meta: { titulo: 'Sons' }, cenas: [
      { titulo: 'Um', passos: [{ tipo: 'dinamite', texto: 'Errado', cor: 'coral', segundos: 1.5 }] },
      { titulo: 'Dois', passos: [{ tipo: 'item', texto: 'Fim' }] }] };
    await p.click('#bAula'); await p.click('#pAula [data-act="export"]');
    await p.fill('#taJson', JSON.stringify(aula)); await p.click('[data-act="jsonApply"]');
    await p.keyboard.press('w'); await p.waitForTimeout(1500); // câmera ligada,
    await p.keyboard.press('d'); await p.waitForTimeout(1200); // no 9:16 em tela cheia, onde o pavio queima
    await silenciar(p);
    assert.strictEqual(await chave(p), 'false');
    // a contagem roda 1,5 s: a primeira janela pega só o pavio, a segunda pega o estouro
    assert.ok(await pico(p, () => p.keyboard.press('ArrowRight'), 800) > .002, 'o pavio ficou mudo');
    assert.ok(await pico(p, async () => {}, 1500) > .1, 'o estouro ficou mudo');
    await p.waitForTimeout(3000);
    assert.ok(await pico(p, () => p.keyboard.press('PageDown')) > .002, 'o apagador ficou mudo');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
