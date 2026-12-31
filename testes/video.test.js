// Critérios do #54: o professor usa um vídeo já gravado no lugar da câmera. O vídeo de teste é 16:9,
// magenta no terço do meio e azul nas laterais, com um tom de 440 Hz; no 9:16 ele precisa preencher o
// palco cortado pelas bordas (só o magenta aparece), entrar na gravação com o som e o MP4 sair com a
// duração certa. A câmera simulada do Chromium é verde, o que separa as duas fontes.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { servir, abrir, corDaTela, caixasMp4, duracaoMvhd, salvarDaPrevia } = require('./apoio');

const VIDEO = path.join(__dirname, 'arquivos', 'fundo-16x9.webm');
let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const magenta = c => c[0] > 140 && c[2] > 140 && c[1] < 90;
const verde = c => c[1] > 90 && c[1] > c[0] + 40 && c[1] > c[2] + 40;

// Abre o balão da câmera e escolhe o vídeo pelo seletor de arquivos, como o professor faz.
async function escolherVideo(p){
  if (!(await p.locator('#bVideo').isVisible())) await p.click('#bCam');
  const seletor = p.waitForEvent('filechooser');
  await p.click('#bVideo');
  await (await seletor).setFiles(VIDEO);
  await p.waitForTimeout(1200);
}

// Cor média de um retângulo de um quadro do vídeo gravado, em coordenadas do vídeo.
async function corNoVideo(p, bytes, segundo, ret){
  return p.evaluate(async ({ b64, segundo, ret }) => {
    const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
    await new Promise((ok, erro) => { v.onloadeddata = ok; v.onerror = () => erro(new Error('vídeo não abriu')); });
    v.currentTime = segundo; await new Promise(ok => { v.onseeked = ok; });
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    const x = c.getContext('2d'); x.drawImage(v, 0, 0);
    return ret.map(([x0, y0, w, h]) => { const d = x.getImageData(x0, y0, w, h).data, m = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += d[i + k];
      return m.map(s => Math.round(s / (d.length / 4))); });
  }, { b64: Buffer.from(bytes).toString('base64'), segundo, ret });
}

test('o vídeo do aparelho toma o lugar da câmera nos dois modos do 9:16, e a câmera volta sem recarregar', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await p.keyboard.press('d'); await p.waitForTimeout(800); // câmera em tela cheia, quadro no cartão (9:16)
    await escolherVideo(p);
    const st = await p.locator('#cCam').boundingBox();
    // acima do cartão, nas duas bordas e no meio: tudo magenta (o 16:9 foi cortado, não espremido)
    for (const fx of [.04, .5, .9]){
      const c = await corDaTela(p, st.x + st.width * fx, st.y + st.height * .08, 12, 12);
      assert.ok(magenta(c), `em tela cheia, a ${fx} da largura deveria aparecer o vídeo: ${c}`);
    }
    // câmera no canto do quadro: o vídeo aparece no canto
    await p.click('#bCanto'); await p.keyboard.press('Escape'); await p.waitForTimeout(800); // fecha o balão, que cobre o canto
    const s = await p.locator('#cBg').boundingBox(); // o quadro inteiro, agora que não está no cartão
    const canto = await corDaTela(p, s.x + s.width * .85, s.y + s.height * .85, 10, 10);
    assert.ok(magenta(canto), `no canto deveria aparecer o vídeo: ${canto}`);
    // de volta à câmera ao vivo
    await p.click('#bCam'); await p.click('#bCamLiga'); await p.keyboard.press('Escape'); await p.waitForTimeout(1500);
    const cam = await corDaTela(p, s.x + s.width * .85, s.y + s.height * .85, 10, 10);
    assert.ok(verde(cam), `a câmera ao vivo deveria voltar: ${cam}`);
    assert.strictEqual(await p.locator('#bVideo').textContent(), 'Usar foto ou vídeo do aparelho'); // #72: o botão aceita foto também
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('gravar sobre o vídeo: o vídeo recomeça, o som entra, a gravação para no fim e o MP4 tem a duração certa', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await p.keyboard.press('d'); await p.waitForTimeout(800);
    await escolherVideo(p);
    await p.keyboard.press('Escape');
    await p.keyboard.press('g'); // sem apertar G de novo: o fim do vídeo encerra a gravação
    const { bytes } = await salvarDaPrevia(p);
    const tipos = caixasMp4(bytes).map(c => c.t);
    assert.ok(!tipos.includes('moof'), `não pode haver moof; caixas: ${tipos.join(' ')}`);
    const dur = duracaoMvhd(bytes);
    assert.ok(dur >= 3.3 && dur <= 5.5, `a gravação deveria ter a duração do vídeo (4 s): ${dur} s`);
    const volume = await p.evaluate(async b64 => {
      const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const buf = await new OfflineAudioContext(1, 48000, 48000).decodeAudioData(u.buffer), d = buf.getChannelData(0);
      let s = 0; const i0 = Math.floor(buf.sampleRate * .5), i1 = Math.min(d.length, Math.floor(buf.sampleRate * 2.5));
      for (let i = i0; i < i1; i++) s += d[i] * d[i]; return Math.sqrt(s / (i1 - i0));
    }, Buffer.from(bytes).toString('base64'));
    assert.ok(volume > .02, `o som do vídeo deveria entrar na gravação (volume ${volume.toFixed(4)})`);
    const [esq, meio, dir] = await corNoVideo(p, bytes, 1, [[20, 60, 80, 80], [440, 60, 200, 80], [980, 60, 80, 80]]);
    for (const c of [esq, meio, dir]) assert.ok(magenta(c), `o quadro gravado deveria mostrar o vídeo cortado pelas bordas: ${JSON.stringify([esq, meio, dir])}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

// Critérios do #79: com o vídeo de fundo, o professor escolhe o som da gravação. O microfone simulado é um
// tom de 1000 Hz, e o vídeo de teste tem um de 440 Hz; a força de cada frequência na gravação diz qual entrou.
const MIC_1000HZ = () => {
  const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  window.__pedidosMic = 0;
  navigator.mediaDevices.getUserMedia = async c => {
    if (!c || !c.audio || c.video) return original(c);
    window.__pedidosMic++;
    const ac = new AudioContext(), o = ac.createOscillator(), g = ac.createGain(), d = ac.createMediaStreamDestination();
    o.frequency.value = 1000; g.gain.value = .3; o.connect(g); g.connect(d); o.start(); ac.resume();
    return d.stream;
  };
};

// Força de uma frequência (Goertzel) entre 0,5 s e 2,5 s do áudio gravado.
async function forcas(p, bytes){
  return p.evaluate(async b64 => {
    const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const buf = await new OfflineAudioContext(1, 48000, 48000).decodeAudioData(u.buffer), d = buf.getChannelData(0), sr = buf.sampleRate;
    const i0 = Math.floor(sr * .5), i1 = Math.min(d.length, Math.floor(sr * 2.5)), n = i1 - i0;
    const forca = f => { const w = 2 * Math.cos(2 * Math.PI * f / sr); let a = 0, b = 0;
      for (let i = i0; i < i1; i++){ const c = d[i] + w * a - b; b = a; a = c; }
      return Math.sqrt(a * a + b * b - w * a * b) / n; };
    return { video: forca(440), mic: forca(1000) };
  }, Buffer.from(bytes).toString('base64'));
}

async function gravarComSom(som){
  const app = await abrir(srv.url, { antes: MIC_1000HZ });
  try {
    const p = app.pagina;
    await p.keyboard.press('d'); await p.waitForTimeout(800);
    await escolherVideo(p);
    const visivel = await p.locator('#segSom').isVisible();
    await p.click(`#segSom [data-som="${som}"]`);
    assert.strictEqual(await p.locator(`#segSom [data-som="${som}"]`).getAttribute('aria-pressed'), 'true');
    await p.keyboard.press('Escape');
    await p.keyboard.press('g'); // o fim do vídeo encerra a gravação, nas três opções
    const { bytes } = await salvarDaPrevia(p);
    const dur = duracaoMvhd(bytes);
    const f = await forcas(p, bytes);
    const pedidos = await p.evaluate(() => window.__pedidosMic);
    assert.deepStrictEqual(app.erros, []);
    return { visivel, dur, f, pedidos };
  } finally { await app.fechar(); }
}

test('#79: a escolha "minha voz" grava o microfone e deixa o som do vídeo fora', async () => {
  const r = await gravarComSom('voz');
  assert.ok(r.visivel, 'a escolha do som deveria aparecer no balão da câmera com o vídeo de fundo');
  assert.strictEqual(r.pedidos, 1, 'o microfone deveria ser pedido');
  assert.ok(r.f.mic > .01, `a voz deveria entrar: ${JSON.stringify(r.f)}`);
  assert.ok(r.f.video < r.f.mic / 10, `o som do vídeo não deveria entrar: ${JSON.stringify(r.f)}`);
  assert.ok(r.dur >= 3.3 && r.dur <= 5.5, `a gravação deveria parar no fim do vídeo (4 s): ${r.dur} s`);
});

test('#79: a escolha "som do vídeo" grava como antes, sem o microfone', async () => {
  const r = await gravarComSom('video');
  assert.strictEqual(r.pedidos, 0, 'o microfone não deveria ser pedido');
  assert.ok(r.f.video > .01, `o som do vídeo deveria entrar: ${JSON.stringify(r.f)}`);
  assert.ok(r.f.mic < r.f.video / 10, `não deveria haver voz: ${JSON.stringify(r.f)}`);
});

test('#79: a escolha "os dois" grava o microfone e o som do vídeo', async () => {
  const r = await gravarComSom('ambos');
  assert.strictEqual(r.pedidos, 1, 'o microfone deveria ser pedido');
  assert.ok(r.f.video > .01 && r.f.mic > .01, `as duas fontes deveriam entrar: ${JSON.stringify(r.f)}`);
});

test('#79: a escolha do som só aparece com um vídeo de fundo', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await p.click('#bCam');
    assert.ok(!(await p.locator('#segSom').isVisible()), 'sem vídeo de fundo, a escolha não aparece');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
