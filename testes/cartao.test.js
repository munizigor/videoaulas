// Critérios do #12, cobrados pelo #13: no modo cartão, a gravação tem 1080x1920, a câmera ocupa
// o fundo, o quadro fica no cartão (x 65 a 1015, y 691 a 1225 no vídeo) e o traço feito no
// cartão aparece no vídeo. A câmera simulada do Chromium mostra uma tela verde.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir, gravar, corDaTela } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

// Abre o vídeo no navegador e devolve uma função que lê a cor (média e máximo) de um retângulo
// de um quadro, em coordenadas do vídeo.
async function quadroDoVideo(pagina, bytes, segundo, faixas = []){
  return pagina.evaluate(async ({ b64, segundo, faixas }) => {
    const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
    await new Promise((ok, erro) => { v.onloadeddata = ok; v.onerror = () => erro(new Error('vídeo não abriu')); });
    v.currentTime = segundo; await new Promise(ok => { v.onseeked = ok; });
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    const x = c.getContext('2d'); x.drawImage(v, 0, 0);
    const ler = (x0, y0, w, h) => { const d = x.getImageData(x0, y0, w, h).data, m = [0, 0, 0], mx = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++){ m[k] += d[i + k]; mx[k] = Math.max(mx[k], d[i + k]); }
      const n = d.length / 4; return { media: m.map(s => Math.round(s / n)), max: mx }; };
    return { w: v.videoWidth, h: v.videoHeight, topo: ler(440, 60, 200, 80), cartao: ler(440, 940, 200, 40), traco: ler(480, 1080, 120, 26), baixo: ler(440, 1700, 200, 80),
      faixas: faixas.map(y => ler(440, y, 200, 30)) };
  }, { b64: Buffer.from(bytes).toString('base64'), segundo, faixas });
}

test('modo cartão: câmera no fundo, quadro no cartão e o traço no vídeo', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(1500);
    await p.keyboard.press('d'); await p.waitForTimeout(1500);
    assert.strictEqual(await p.evaluate(() => document.body.classList.contains('cartao')), true, 'o modo cartão não ligou');
    // traço horizontal no meio do cartão, a 3/4 da altura dele
    const r = await p.locator('#cDraw').boundingBox();
    await p.mouse.move(r.x + r.width * .25, r.y + r.height * .75); await p.mouse.down();
    await p.mouse.move(r.x + r.width * .75, r.y + r.height * .75, { steps: 12 }); await p.mouse.up();
    const { bytes } = await gravar(p, 3);
    const f = await quadroDoVideo(p, bytes, 1.5);
    assert.deepStrictEqual([f.w, f.h], [1080, 1920]);
    const verde = c => c.media[1] > 90 && c.media[1] > c.media[0] + 40 && c.media[1] > c.media[2] + 40;
    assert.ok(verde(f.topo), `acima do cartão deveria aparecer a câmera: ${JSON.stringify(f.topo)}`);
    assert.ok(verde(f.baixo), `abaixo do cartão deveria aparecer a câmera: ${JSON.stringify(f.baixo)}`);
    assert.ok(f.cartao.media.every(v => v < 80), `no meio do cartão deveria estar o quadro-negro: ${JSON.stringify(f.cartao)}`);
    assert.ok(f.traco.max.every(v => v > 170), `o traço de giz deveria aparecer no vídeo: ${JSON.stringify(f.traco)}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

const verde = c => c[1] > 90 && c[1] > c[0] + 40 && c[1] > c[2] + 40;
const quadroNegro = c => c.every(v => v < 80);

// #15: na tela, com a câmera ligada, o professor vê o cartão por cima da câmera.
test('modo cartão: a tela mostra o cartão por cima da câmera', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(1500);
    await p.keyboard.press('d'); await p.waitForTimeout(1500);
    const st = await p.locator('#stage').boundingBox(), r = await p.locator('#cBg').boundingBox();
    const meio = await corDaTela(p, r.x + r.width * .4, r.y + r.height * .5, r.width * .2, r.height * .1);
    const acima = await corDaTela(p, st.x + st.width * .4, st.y + st.height * .05, st.width * .2, st.height * .04);
    assert.ok(verde(acima), `acima do cartão a tela deveria mostrar a câmera: ${acima}`);
    assert.ok(quadroNegro(meio), `o meio do cartão deveria mostrar o quadro-negro na tela: ${meio}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

// #15 e #19: o balão da câmera escolhe a posição do cartão (alto, meio, baixo); a escolha vale para a
// gravação, para o desenho e para a próxima abertura do app. Nos extremos o cartão fica a 3% da
// borda: baixo vai de 1254 a 1862 no vídeo; alto vai de 58 a 666 (o cartão tem 608 de altura desde 04/12/2026). Desde o #36 a escolha é direta,
// no balão do botão Câmera, e não mais um botão que gira entre as três.
const abrirBalaoCam = async p => { if (!await p.locator('#pCam').evaluate(b => b.classList.contains('on'))) await p.click('#bCam'); };
const posicao = async (p, nome) => { await abrirBalaoCam(p); await p.click(`#segTam button:has-text("${nome}")`); await p.keyboard.press('Escape'); }; // fecha o balão para não ficar sobre a área do risco
const posicaoAtual = async p => { await abrirBalaoCam(p); const t = await p.locator('#segTam [aria-pressed="true"]').textContent(); await p.keyboard.press('Escape'); return t; };
test('modo cartão: o cartão muda de posição pelo balão da câmera e a escolha fica guardada', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(1500);
    await p.keyboard.press('d'); await p.waitForTimeout(800);
    assert.match(await posicaoAtual(p), /meio/i);
    await posicao(p, 'Embaixo'); assert.match(await posicaoAtual(p), /embaixo/i);
    await p.waitForTimeout(800);
    const r = await p.locator('#cDraw').boundingBox();
    await p.mouse.move(r.x + r.width * .25, r.y + r.height * .75); await p.mouse.down();
    await p.mouse.move(r.x + r.width * .75, r.y + r.height * .75, { steps: 12 }); await p.mouse.up();
    const { bytes } = await gravar(p, 2);
    const f = await quadroDoVideo(p, bytes, 1, [1150, 1500, 1698, 1880]);
    assert.ok(verde(f.faixas[0].media), `com o cartão baixo, y=1150 deveria ser câmera: ${JSON.stringify(f.faixas[0])}`);
    assert.ok(quadroNegro(f.faixas[1].media), `com o cartão baixo, y=1500 deveria ser o quadro: ${JSON.stringify(f.faixas[1])}`);
    assert.ok(f.faixas[2].max.every(v => v > 170), `o traço deveria aparecer no cartão baixo, perto de y=1710: ${JSON.stringify(f.faixas[2])}`);
    assert.ok(verde(f.faixas[3].media), `abaixo do cartão baixo sobra uma margem de câmera: ${JSON.stringify(f.faixas[3])}`);
    // alto, conferido na tela: o cartão ocupa de 3% a 35% da altura do palco
    await posicao(p, 'No alto'); assert.match(await posicaoAtual(p), /alto/i);
    await p.waitForTimeout(800);
    const st = await p.locator('#stage').boundingBox(), faixa = y => corDaTela(p, st.x + st.width * .4, st.y + st.height * y, st.width * .2, st.height * .015);
    assert.ok(verde(await faixa(.005)), 'acima do cartão alto sobra uma margem de câmera');
    assert.ok(quadroNegro(await faixa(.2)), `com o cartão alto, 20% da altura deveria ser o quadro: ${await faixa(.2)}`);
    assert.ok(verde(await faixa(.37)), `com o cartão alto, 37% da altura deveria ser câmera: ${await faixa(.37)}`);
    await posicao(p, 'Embaixo'); assert.match(await posicaoAtual(p), /embaixo/i);
    await p.reload(); await p.waitForTimeout(1000);
    assert.match(await posicaoAtual(p), /embaixo/i, 'a posição deveria continuar depois de abrir o app de novo');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

// #21: a alça acima do quadro arrasta o quadro na vertical, entre as margens de 3%. A alça só
// aparece na tela, fora da gravação; riscar dentro do quadro não o move; a posição fica guardada.
test('modo cartão: a alça arrasta o quadro, na tela e no vídeo', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(1500);
    await p.keyboard.press('d'); await p.waitForTimeout(800);
    const alca = p.locator('#alcaCartao');
    assert.ok(await alca.isVisible(), 'a alça deveria aparecer no modo cartão');
    const st = await p.locator('#stage').boundingBox(), topo = async () => ((await p.locator('#cBg').boundingBox()).y - st.y) / st.height;
    const arrastar = async dy => { const a = await alca.boundingBox(); await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down(); await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2 + dy, { steps: 10 }); await p.mouse.up(); await p.waitForTimeout(300); };
    // do meio (33%) para 58% da altura
    await arrastar(st.height * .25);
    assert.ok(Math.abs(await topo() - .58) < .01, `o quadro deveria ir para 58% da altura: ${await topo()}`);
    // riscar dentro do quadro não o move
    const r = await p.locator('#cDraw').boundingBox();
    await p.mouse.move(r.x + r.width * .3, r.y + r.height * .5); await p.mouse.down();
    await p.mouse.move(r.x + r.width * .3, r.y + r.height * .9, { steps: 8 }); await p.mouse.up();
    assert.ok(Math.abs(await topo() - .58) < .01, `riscar não deveria mover o quadro: ${await topo()}`);
    // durante a gravação a alça some; o vídeo mostra o quadro na posição arrastada, sem a alça
    await p.keyboard.press('g');
    await p.waitForFunction(() => document.body.classList.contains('gravando'), null, { timeout: 15000 });
    assert.ok(!(await alca.isVisible()), 'a alça não deveria aparecer durante a gravação');
    await p.waitForTimeout(2000);
    const baixou = p.waitForEvent('download', { timeout: 30000 }); await p.keyboard.press('g');
    const bytes = require('node:fs').readFileSync(await (await baixou).path());
    const f = await quadroDoVideo(p, bytes, 1, [960, 1440, 1109]);
    assert.ok(verde(f.faixas[0].media), `acima do quadro arrastado, y=960 deveria ser câmera: ${JSON.stringify(f.faixas[0])}`);
    assert.ok(quadroNegro(f.faixas[1].media), `y=1440 deveria ser o quadro arrastado: ${JSON.stringify(f.faixas[1])}`);
    assert.ok(!f.faixas[2].media.every(v => v > 170), `a alça não deveria aparecer no vídeo: ${JSON.stringify(f.faixas[2])}`);
    assert.ok(await alca.isVisible(), 'a alça deveria voltar depois da gravação');
    // não passa das margens
    await arrastar(-st.height);
    assert.ok(Math.abs(await topo() - .03) < .01, `o quadro deveria parar a 3% do topo: ${await topo()}`);
    await arrastar(st.height * .3);
    const guardado = await topo();
    await p.reload(); await p.waitForTimeout(1000);
    assert.ok(Math.abs(await topo() - guardado) < .01, `a posição deveria continuar depois de reabrir: ${await topo()} em vez de ${guardado}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
