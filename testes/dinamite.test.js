// Critérios do #45: o passo "dinamite". No 9:16 com a câmera em tela cheia, o pavio queima pela
// base do cartão até a dinamite do lado de fora; no estouro a resposta aparece e o enunciado
// esmaece. A gravação mostra o mesmo, com o som. Nos outros modos, é uma pausa que revela a resposta.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir, duracaoMvhd, salvarDaPrevia } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const SEG = 1.5;
// Só o título e a dinamite: o meio do cartão fica vazio até o estouro.
const SO_DINAMITE = { meta: { titulo: 'Dinamite' }, cenas: [{ titulo: 'Qualquer tempo?', passos: [
  { tipo: 'dinamite', texto: 'Errado', cor: 'coral', segundos: SEG }] }] };
// Com um enunciado antes, para ver o esmaecer.
const COM_ENUNCIADO = { meta: { titulo: 'Dinamite' }, cenas: [{ titulo: 'Qualquer tempo?', passos: [
  { tipo: 'item', texto: 'O presidente pode se ausentar do país por qualquer tempo sem licença do Congresso.' },
  { tipo: 'dinamite', texto: 'Errado', cor: 'coral', segundos: SEG }] }] };

async function carregar(p, aula){
  await p.click('#bAula'); await p.click('#pAula [data-act="export"]');
  await p.fill('#taJson', JSON.stringify(aula)); await p.click('[data-act="jsonApply"]');
  await p.waitForTimeout(200);
}
async function modoCartao(p){
  await p.keyboard.press('w'); await p.waitForTimeout(1500);
  await p.keyboard.press('d'); await p.waitForTimeout(1200);
  assert.strictEqual(await p.evaluate(() => document.body.classList.contains('cartao')), true, 'o modo cartão não ligou');
}
const avancar = async p => { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(80); };
const voltar = async p => { await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(80); };

// Regiões em coordenadas do vídeo (1080 x 1920 no 9:16), a partir do cartão na posição padrão
// (topo a 33% da altura, 950 de largura): a dinamite, fora do cartão, embaixo à direita; o meio do
// cartão, onde a resposta aparece; e o começo das linhas do enunciado, à esquerda.
const K = { x: 65, y: 1920 * .33, w: 950, h: 950 * 640 / 1000 };
const R = {
  din: { x: K.x + K.w - 320, y: K.y + K.h + 5, w: 200, h: 240 },
  meio: { x: K.x + K.w * .38, y: K.y + K.h * .48, w: K.w * .24, h: K.h * .24 },
  enun: { x: K.x + K.w * .06, y: K.y + K.h * .3, w: K.w * .24, h: K.h * .4 },
  enunEsq: { x: K.x + K.w * .06, y: K.y + K.h * .3, w: K.w * .12, h: K.h * .4 } // só o começo das linhas, longe da resposta
};
// Lê uma região do vídeo na tela: a cor média e a fração de pixels vermelhos (a dinamite).
async function naTela(p, r){
  const st = await p.locator('#stage').boundingBox(), k = st.width / 1080;
  const png = await p.screenshot({ clip: { x: st.x + r.x * k, y: st.y + r.y * k, width: r.w * k, height: r.h * k } });
  return p.evaluate(async b64 => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    return ler(x.getImageData(0, 0, c.width, c.height).data);
    function ler(d){ const m = [0, 0, 0]; let red = 0, claros = 0; for (let i = 0; i < d.length; i += 4){ for (let k = 0; k < 3; k++) m[k] += d[i + k]; if (d[i] > 120 && d[i] > d[i + 1] + 60 && d[i] > d[i + 2] + 50) red++; if (d[i] + d[i + 1] + d[i + 2] > 165) claros++; }
      const n = d.length / 4; return { media: m.map(v => Math.round(v / n)), vermelho: red / n, claros: claros / n }; }
  }, png.toString('base64'));
}
const temDinamite = c => c.vermelho > .2;
const semDinamite = c => c.vermelho < .03;
const luz = c => c.media[0] + c.media[1] + c.media[2];
// A resposta é coral: conta como pixel vermelho, e o giz branco do enunciado não.
const resposta = c => c.vermelho > .02;

test('a aula com dinamite abre sem erro e a ajuda descreve o passo', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await carregar(p, COM_ENUNCIADO);
    assert.match(await p.textContent('#status'), /passo 0\/2/);
    await p.click('[data-act="help"]');
    const ajuda = await p.textContent('#mHelp');
    assert.match(ajuda, /dinamite/); assert.match(ajuda, /segundos/);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('no cartão, o pavio queima até a dinamite e o estouro mostra a resposta e tira o enunciado', async () => {
  const app = await abrir(srv.url, { largura: 600, altura: 1100 });
  try {
    const p = app.pagina;
    await carregar(p, COM_ENUNCIADO);
    await p.keyboard.press('a'); await p.waitForTimeout(600);
    await modoCartao(p);
    await avancar(p); await p.waitForTimeout(800);
    assert.ok(temDinamite(await naTela(p, R.din)), 'a dinamite deveria estar fora do cartão antes do passo');
    const enunAntes = luz(await naTela(p, R.enun));
    await avancar(p); await p.waitForTimeout(SEG * 1000 * .2); // cedo no pavio: as duas capturas demoram com a máquina carregada
    assert.ok(temDinamite(await naTela(p, R.din)), 'durante o pavio a dinamite continua lá');
    assert.ok(!resposta(await naTela(p, R.meio)), 'a resposta não aparece antes do estouro');
    await p.waitForTimeout(SEG * 1000 * .8 + 1800);
    const meio = await naTela(p, R.meio);
    assert.ok(resposta(meio), `a resposta em coral deveria aparecer: ${JSON.stringify(meio)}`);
    assert.ok(luz(await naTela(p, R.enun)) < enunAntes - 15, 'o enunciado deveria sair');
    // o enunciado sai de todo: onde ele estava fica só o fundo do cartão, sem sombra do texto atrás da resposta
    const giz = (await naTela(p, R.enunEsq)).claros;
    assert.ok(giz < .005, `o enunciado não pode ficar visível atrás da resposta: ${(giz * 100).toFixed(1)}% de pixels de giz`);
    assert.ok(semDinamite(await naTela(p, R.din)), 'depois do estouro a dinamite some e volta a câmera');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

// O estouro se espalha pelo vídeo inteiro: o clarão e o pó chegam ao canto de cima, à esquerda,
// longe da dinamite, que fica embaixo à direita. O cDin é a camada que a gravação também compõe.
test('no cartão, o estouro cobre o vídeo inteiro, até o canto oposto ao da dinamite', async () => {
  const app = await abrir(srv.url, { largura: 600, altura: 1100 });
  try {
    const p = app.pagina;
    await carregar(p, SO_DINAMITE);
    await p.keyboard.press('a'); await p.waitForTimeout(600);
    await modoCartao(p);
    await avancar(p); await p.waitForTimeout(300);
    const cantoPintado = () => { const c = document.querySelector('#cDin'), w = Math.round(c.width * .25), h = Math.round(c.height * .12);
      const d = c.getContext('2d').getImageData(0, 0, w, h).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) return true; return false; };
    assert.strictEqual(await p.evaluate(cantoPintado), false, 'antes do estouro o canto de cima fica livre');
    await avancar(p);
    await p.waitForFunction(cantoPintado, null, { timeout: SEG * 1000 + 1500, polling: 30 });
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

// Os efeitos usam o three.js (04/12/2026): ele carrega quando a cena tem dinamite e desenha o estouro.
// Sem internet para a CDN, o estouro continua, no desenho 2D, e sem erro.
test('o estouro usa o three.js, e sem a CDN volta ao desenho 2D sem erro', async () => {
  for (const semRede of [false, true]){
    const app = await abrir(srv.url, { largura: 600, altura: 1100, preparar: semRede ? pg => pg.context().route(/three@/, r => r.abort()) : null });
    try {
      const p = app.pagina;
      await carregar(p, SO_DINAMITE);
      await p.keyboard.press('a'); await p.waitForTimeout(600);
      await modoCartao(p);
      await p.waitForTimeout(1500); // a cena com dinamite já pede o three.js, antes de o pavio acender
      assert.strictEqual(await p.evaluate(() => document.body.dataset.efeitos || ''), semRede ? '' : '3d', semRede ? 'sem a CDN não há 3D' : 'o three.js deveria ter carregado');
      await avancar(p); // acende o pavio
      // o fogo esconde o vídeo inteiro: em algum instante, quase todo pixel é opaco e boa parte é laranja ou vermelha
      const fogo = await p.evaluate(ate => new Promise(ok => { const c = document.querySelector('#cDin'), t0 = performance.now(); let cobre = 0, quente = 0;
        const olhar = () => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, q = 0;
          for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200){ n++; if (d[i] > 120 && d[i] > d[i + 2] + 90) q++; }
          const t = d.length / 4; cobre = Math.max(cobre, n / t); quente = Math.max(quente, q / t);
          performance.now() - t0 < ate ? setTimeout(olhar, 40) : ok({ cobre, quente }); }; olhar(); }), SEG * 1000 + 1500);
      assert.ok(fogo.cobre > .97, `o fogo deveria esconder o vídeo inteiro (${semRede ? '2D' : '3D'}): ${JSON.stringify(fogo)}`);
      assert.ok(fogo.quente > .4, `o estouro deveria ser de fogo (${semRede ? '2D' : '3D'}): ${JSON.stringify(fogo)}`);
      await p.waitForTimeout(800);
      const resto = await p.evaluate(() => { const c = document.querySelector('#cDin'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return true; return false; });
      assert.strictEqual(resto, false, 'a fumaça some e deixa a resposta à vista');
      assert.deepStrictEqual(app.erros, []);
    } finally { await app.fechar(); }
  }
});

test('voltar um passo durante o pavio ou depois do estouro restaura a cena', async () => {
  const app = await abrir(srv.url, { largura: 600, altura: 1100 });
  try {
    const p = app.pagina;
    await carregar(p, COM_ENUNCIADO);
    await p.keyboard.press('a'); await p.waitForTimeout(600);
    await modoCartao(p);
    await avancar(p); await p.waitForTimeout(800);
    const enunAntes = luz(await naTela(p, R.enun));
    // durante o pavio: volta e espera passar a hora em que estouraria
    await avancar(p); await p.waitForTimeout(400); await voltar(p); await p.waitForTimeout(SEG * 1000 + 600);
    assert.ok(temDinamite(await naTela(p, R.din)), 'a dinamite deveria continuar inteira');
    assert.ok(!resposta(await naTela(p, R.meio)), 'sem estouro, a resposta não aparece');
    assert.ok(luz(await naTela(p, R.enun)) > enunAntes - 15, 'o enunciado continua inteiro');
    // depois do estouro
    await avancar(p); await p.waitForTimeout(SEG * 1000 + 1800);
    assert.ok(resposta(await naTela(p, R.meio)), 'a resposta deveria ter aparecido');
    await voltar(p); await p.waitForTimeout(800);
    assert.ok(temDinamite(await naTela(p, R.din)), 'a dinamite deveria voltar');
    assert.ok(!resposta(await naTela(p, R.meio)), 'a resposta deveria sumir');
    assert.ok(luz(await naTela(p, R.enun)) > enunAntes - 15, 'o enunciado deveria voltar inteiro');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

// Sem microfone, para o som do vídeo ser só o do quadro: o chiado e o estouro.
const SEM_MIC = () => {
  const orig = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = c => c && c.video ? orig(c) : Promise.reject(new DOMException('sem microfone no teste', 'NotFoundError'));
};

test('a gravação mostra o pavio, a dinamite fora do cartão e o estouro, com o som e a duração certa', async () => {
  const app = await abrir(srv.url, { largura: 600, altura: 1100, antes: SEM_MIC });
  try {
    const p = app.pagina;
    await carregar(p, SO_DINAMITE);
    await p.keyboard.press('a'); await p.waitForTimeout(600);
    await modoCartao(p);
    await p.keyboard.press('g');
    await p.waitForFunction(() => document.body.classList.contains('gravando'), null, { timeout: 15000 });
    await p.waitForTimeout(1000);
    await avancar(p); // o pavio acende perto do segundo 1 do vídeo e estoura perto do 2,5
    await p.waitForTimeout(3500);
    await p.keyboard.press('g');
    const { bytes } = await salvarDaPrevia(p);
    const dur = duracaoMvhd(bytes);
    assert.ok(dur >= 4 && dur <= 6.5, `duração no mvhd: ${dur} s`);
    const v = await p.evaluate(async ({ b64, R }) => {
      const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const vid = document.createElement('video'); vid.muted = true; vid.src = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
      await new Promise((ok, erro) => { vid.onloadeddata = ok; vid.onerror = () => erro(new Error('vídeo não abriu')); });
      const c = document.createElement('canvas'); c.width = vid.videoWidth; c.height = vid.videoHeight; const x = c.getContext('2d');
      const ler = r => { const d = x.getImageData(r.x, r.y, r.w, r.h).data, m = [0, 0, 0]; let red = 0;
        for (let i = 0; i < d.length; i += 4){ for (let k = 0; k < 3; k++) m[k] += d[i + k]; if (d[i] > 120 && d[i] > d[i + 1] + 60 && d[i] > d[i + 2] + 50) red++; }
        const n = d.length / 4; return { media: m.map(s => Math.round(s / n)), vermelho: red / n }; };
      const quadro = async t => { vid.currentTime = t; await new Promise(ok => { vid.onseeked = ok; }); x.drawImage(vid, 0, 0); return { din: ler(R.din), meio: ler(R.meio) }; };
      const antes = await quadro(.5), queima = await quadro(1.8), depois = await quadro(4.2);
      // som: energia em janelas de 0,2 s
      const buf = await new OfflineAudioContext(1, 48000, 48000).decodeAudioData(u.buffer.slice(0));
      const d = buf.getChannelData(0), sr = buf.sampleRate;
      const rms = (a, b) => { let s = 0, n = 0; for (let i = Math.floor(a * sr); i < Math.min(d.length, b * sr); i++){ s += d[i] * d[i]; n++; } return n ? Math.sqrt(s / n) : 0; };
      const janelas = []; for (let t = 0; t < buf.duration; t += .2) janelas.push(rms(t, t + .2));
      return { w: vid.videoWidth, h: vid.videoHeight, antes, queima, depois, silencio: rms(.1, .6), chiado: rms(1.4, 2.0), pico: Math.max(...janelas) };
    }, { b64: bytes.toString('base64'), R });
    assert.deepStrictEqual([v.w, v.h], [1080, 1920]);
    assert.ok(temDinamite(v.antes.din), `a dinamite deveria estar no vídeo, fora do cartão: ${JSON.stringify(v.antes.din)}`);
    assert.ok(temDinamite(v.queima.din), `durante o pavio a dinamite continua no vídeo: ${JSON.stringify(v.queima.din)}`);
    assert.ok(semDinamite(v.depois.din), `depois do estouro, a câmera no lugar da dinamite: ${JSON.stringify(v.depois.din)}`);
    assert.ok(!resposta(v.antes.meio) && resposta(v.depois.meio), `a resposta deveria aparecer no vídeo: ${JSON.stringify(v.antes.meio)} → ${JSON.stringify(v.depois.meio)}`);
    assert.ok(v.chiado > v.silencio * 3 && v.chiado > .002, `o chiado do pavio deveria estar no áudio: ${v.silencio} → ${v.chiado}`);
    assert.ok(v.pico > v.chiado * 2, `o estouro deveria ser o som mais forte: chiado ${v.chiado}, pico ${v.pico}`);
  } finally { await app.fechar(); }
});

// No 16:9 a pausa fica embaixo, à esquerda da área livre; o texto começa a 7% da largura, a 85% da altura.
test('fora do cartão, a dinamite é uma pausa que mostra a resposta no fim da contagem', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await carregar(p, SO_DINAMITE);
    assert.strictEqual(await p.textContent('#segFormato [aria-pressed="true"]'), '16:9');
    const st = await p.locator('#stage').boundingBox();
    const ler = async () => { const png = await p.screenshot({ clip: { x: st.x + st.width * .07, y: st.y + st.height * .82, width: st.width * .1, height: st.height * .07 } });
      return p.evaluate(async b64 => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height).data; let m = 0; for (let i = 0; i < d.length; i += 4) m = Math.max(m, d[i] + d[i + 1] + d[i + 2]); return m; }, png.toString('base64')); };
    const antes = await ler();
    await avancar(p); await p.waitForTimeout(500);
    const durante = await ler();
    await p.waitForTimeout(SEG * 1000 + 600);
    const fim = await ler();
    assert.ok(durante < antes + 60, `a resposta não aparece durante a contagem: ${antes} → ${durante}`);
    assert.ok(fim > durante + 150, `a resposta deveria aparecer no fim da contagem: ${durante} → ${fim}`);
    const din = await p.evaluate(() => { const c = document.querySelector('#cDin'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return true; return false; });
    assert.strictEqual(din, false, 'fora do cartão não há dinamite desenhada');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

// Depois do estouro o cartão mostra só a resposta: o título sai em todos os temas e volta com um passo atrás.
// Nas alternativas, em que o cartão continua à vista, o título fica.
test('no estouro o título sai do cartão, e só fica quando as alternativas continuam à vista', async () => {
  const app = await abrir(srv.url, { largura: 600, altura: 1100 });
  try {
    const p = app.pagina;
    // pixels azuis (a cor do título) no alto do cartão; a resposta é coral, vermelha ou escura
    const faixa = () => p.evaluate(() => { const c = document.querySelector('#cMain'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height * .17 | 0).data; let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 100 && d[i + 2] > d[i] + 60) n++; return n; });
    const estourar = async (tema, extra) => {
      const aula = { meta: { titulo: 'T', formato: '9:16', tema }, cenas: [{ id: 'q', titulo: 'PCDF · 2021', cor_titulo: 'azul', passos: [
        { tipo: 'item', texto: 'Todo bombeiro dorme bem?' }, { tipo: 'dinamite', texto: 'Resposta nos comentários 👇', cor: 'coral', segundos: 1, ...extra }] }] };
      await p.click('#bAula'); await p.fill('#inTitulo', ''); await p.fill('#taTexto', JSON.stringify(aula)); await p.click('#bTextoAplicar'); await p.waitForTimeout(300);
      if (!(await p.evaluate(() => document.body.classList.contains('cartao')))){ await p.keyboard.press('d'); await p.waitForTimeout(800); }
      await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1500); const antes = await faixa();
      await p.keyboard.press('ArrowRight'); await p.waitForTimeout(3600); const depois = await faixa();
      await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(600); return { antes, depois, volta: await faixa() };
    };
    for (const tema of ['quadro-negro', 'folha-de-prova']){
      const n = await estourar(tema, {});
      assert.ok(n.antes > 200 && n.depois === 0, `${tema}: o título sai no estouro: ${JSON.stringify(n)}`);
      assert.ok(n.volta > n.antes * .9, `${tema}: voltar um passo traz o título: ${JSON.stringify(n)}`);
    }
    const alt = await estourar('quadro-negro', { desfecho: 'faixa' });
    assert.ok(alt.depois > alt.antes * .9, `nas alternativas o título fica: ${JSON.stringify(alt)}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
