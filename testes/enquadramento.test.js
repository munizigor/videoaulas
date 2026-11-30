// Critérios do #43: a câmera não segue mais o rosto. O recorte fica parado (no canto do 9:16 e em tela
// cheia), o detector de rosto não é baixado, e o recorte de fundo continua usando o MediaPipe.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir } = require('./apoio');
const fs = require('node:fs');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

// Câmera simulada: um degradê fixo (vermelho cresce para a direita, verde para baixo, azul constante 200),
// que diz no vídeo qual pedaço da imagem foi recortado, e um quadrado escuro que anda, como uma pessoa.
function camera(w, h){
  return `(() => {
  const md = navigator.mediaDevices;
  md.enumerateDevices = async () => [{ kind: 'videoinput', deviceId: 'cam', label: '' }];
  md.getUserMedia = async c => {
    if (c.audio && !c.video){ const ac = new AudioContext(), o = ac.createOscillator(), d = ac.createMediaStreamDestination(); o.connect(d); o.start(); return d.stream; }
    const base = document.createElement('canvas'); base.width = ${w}; base.height = ${h}; const b = base.getContext('2d'), img = b.createImageData(${w}, ${h});
    for (let y = 0; y < ${h}; y++) for (let x = 0; x < ${w}; x++){ const i = (y * ${w} + x) * 4; img.data[i] = x * 255 / ${w}; img.data[i + 1] = y * 255 / ${h}; img.data[i + 2] = 200; img.data[i + 3] = 255; }
    b.putImageData(img, 0, 0);
    const cv = document.createElement('canvas'); cv.width = ${w}; cv.height = ${h}; const x = cv.getContext('2d'); let t = 0;
    setInterval(() => { t++; x.drawImage(base, 0, 0); x.fillStyle = '#111'; x.fillRect((${w} * .1) + (t * 7) % (${w} * .6), ${h} * .55, ${w} * .2, ${h} * .2); }, 50);
    const st = cv.captureStream(15), tr = st.getVideoTracks()[0], orig = tr.getSettings.bind(tr);
    tr.getSettings = () => ({ ...orig(), deviceId: 'cam', facingMode: 'user' });
    return st;
  };
})();`;
}
// MediaPipe e modelos: nada sai para a rede nos testes; só se registra o que foi pedido.
const pedidosMp = async p => {
  const pedidos = [];
  await p.context().route(/cdn\.jsdelivr\.net\/npm\/@mediapipe|storage\.googleapis\.com\/mediapipe-models/, r => { pedidos.push(r.request().url()); r.abort(); });
  return pedidos;
};
async function gravarSegundos(p, s){
  await p.keyboard.press('g');
  await p.waitForFunction(() => document.body.classList.contains('gravando'), null, { timeout: 15000 });
  await p.waitForTimeout(s * 1000);
  const baixou = p.waitForEvent('download', { timeout: 30000 }); await p.keyboard.press('g');
  return fs.readFileSync(await (await baixou).path());
}
// Em cada instante, o vermelho e o verde do degradê no primeiro ponto da câmera na coluna do meio do vídeo
// (onde o recorte começa; as laterais podem ter uma cópia desfocada e parada da imagem inteira), e o
// vermelho médio da câmera numa linha do vídeo.
async function recortes(p, bytes, instantes){
  return p.evaluate(async ({ b64, instantes }) => {
    const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
    await new Promise((ok, erro) => { v.onloadeddata = ok; v.onerror = () => erro(new Error('vídeo não abriu')); });
    const c = document.createElement('canvas'), saida = [];
    for (const t of instantes){
      v.currentTime = t; await new Promise(ok => { v.onseeked = ok; });
      c.width = v.videoWidth; c.height = v.videoHeight; const x = c.getContext('2d'); x.drawImage(v, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data, ehCam = i => Math.abs(d[i + 2] - 200) < 25 && d[i + 1] > 10;
      let topo = null;
      const meio = Math.round(c.width / 2);
      for (let y = 0; y < c.height; y++){ const i = (y * c.width + meio) * 4; if (ehCam(i)){ const j = ((y + 6) * c.width + meio) * 4; topo = { y, r: d[j], g: d[j + 1] }; break; } }
      let soma = 0, n = 0; const linha = topo ? Math.min(c.height - 1, topo.y + 20) : 0;
      for (let xx = 0; xx < c.width; xx++){ const i = (linha * c.width + xx) * 4; if (ehCam(i)){ soma += d[i]; n++; } }
      saida.push({ topo, vermelhoMedio: n ? soma / n : null });
    }
    return saida;
  }, { b64: Buffer.from(bytes).toString('base64'), instantes });
}
const perto = (a, b, tol = 14) => Math.abs(a - b) <= tol;

test('com a câmera em pé no canto do 9:16, o recorte não se move quando a pessoa se move', async () => {
  const app = await abrir(srv.url, { largura: 390, altura: 844, antes: camera(480, 640) });
  try {
    const p = app.pagina, pedidos = await pedidosMp(p);
    await p.keyboard.press('a'); await p.keyboard.press('w'); await p.waitForTimeout(800);
    await p.click('#bCam'); await p.click('#segTam button:has-text("Grande")'); await p.keyboard.press('Escape');
    const bytes = await gravarSegundos(p, 3.5);
    const [a, b, c] = await recortes(p, bytes, [.8, 1.9, 3]);
    assert.ok(a.topo, 'a câmera deveria aparecer no vídeo');
    for (const [k, f] of [['1,9s', b], ['3s', c]])
      assert.ok(perto(f.topo.r, a.topo.r) && perto(f.topo.g, a.topo.g) && perto(f.topo.y, a.topo.y, 4), `o recorte em ${k} deveria ser o mesmo de 0,8s: ${JSON.stringify([a.topo, f.topo])}`);
    assert.deepStrictEqual(pedidos, [], 'o detector de rosto não deveria ser baixado');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('com a câmera deitada em tela cheia, o recorte fica centralizado e parado', async () => {
  const app = await abrir(srv.url, { largura: 390, altura: 844, antes: camera(640, 480) });
  try {
    const p = app.pagina, pedidos = await pedidosMp(p);
    await p.keyboard.press('w'); await p.waitForTimeout(800);
    await p.keyboard.press('d'); await p.waitForTimeout(1200);
    const bytes = await gravarSegundos(p, 3.5);
    const fotos = await recortes(p, bytes, [.8, 1.9, 3]);
    for (const f of fotos) assert.ok(f.vermelhoMedio !== null && perto(f.vermelhoMedio, 127.5), `o recorte deveria ficar no centro da imagem (vermelho médio perto de 127): ${JSON.stringify(f)}`);
    assert.deepStrictEqual(pedidos, [], 'o detector de rosto não deveria ser baixado');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('o recorte de fundo continua pedindo o MediaPipe, e só ele', async () => {
  const app = await abrir(srv.url, { largura: 1366, altura: 768, antes: camera(640, 480) });
  try {
    const p = app.pagina, pedidos = await pedidosMp(p);
    await p.keyboard.press('w'); await p.waitForTimeout(800);
    assert.deepStrictEqual(pedidos, [], 'com a câmera ligada, nada do MediaPipe é pedido');
    await p.click('#bCam'); await p.click('#bFundo'); await p.waitForTimeout(1500);
    assert.ok(pedidos.some(u => /tasks-vision/.test(u)), `o "Sem fundo" deveria pedir a biblioteca do MediaPipe: ${pedidos.join(', ')}`);
    assert.ok(!pedidos.some(u => /face_detector/.test(u)), 'o modelo de rosto nunca é pedido');
  } finally { await app.fechar(); }
});
