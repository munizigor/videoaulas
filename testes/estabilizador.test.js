// Critérios do #91: no círculo, o recorte acompanha o rosto sem seguir tremida; desligado, ou nos outros
// formatos, fica parado e nada é baixado; no vídeo contínuo a câmera já encolhe em direção ao rosto.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { servir, abrir, gravar } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());
const CONTINUA = fs.readFileSync(path.join(__dirname, '..', 'docs', 'exemplo-continuo.json'), 'utf8');

// Câmera em pé de 720x1280: fundo azul com um quadrado vermelho no lugar do rosto, que o teste move
// (window.__rosto, em pixels da câmera; null some com ele).
const CAMERA = `(() => {
  window.__rosto = { x: 360, y: 1000, h: 240 };
  const md = navigator.mediaDevices;
  md.enumerateDevices = async () => [{ kind: 'videoinput', deviceId: 'cam', label: '' }];
  md.getUserMedia = async c => {
    if (c.audio && !c.video){ const ac = new AudioContext(), o = ac.createOscillator(), d = ac.createMediaStreamDestination(); o.connect(d); o.start(); return d.stream; }
    const cv = document.createElement('canvas'); cv.width = 720; cv.height = 1280; const x = cv.getContext('2d');
    setInterval(() => { x.fillStyle = '#2030e0'; x.fillRect(0, 0, 720, 1280); const r = window.__rosto; if (r){ x.fillStyle = '#ff0000'; x.fillRect(r.x - r.h / 2, r.y - r.h / 2, r.h, r.h); } }, 30);
    const st = cv.captureStream(30), tr = st.getVideoTracks()[0], orig = tr.getSettings.bind(tr);
    tr.getSettings = () => ({ ...orig(), deviceId: 'cam', facingMode: 'user' });
    return st;
  };
})();`;
// Detector simulado: acha a caixa do vermelho na imagem que o app entrega.
const DETECTOR = `export const FilesetResolver = { forVisionTasks: async () => ({}) };
export const FaceDetector = { createFromOptions: async () => ({ detectForVideo(c){
  const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){ const i = (y * w + x) * 4; if (d[i] > 150 && d[i + 2] < 110){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  return { detections: x1 < 0 ? [] : [{ boundingBox: { originX: x0, originY: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 } }] };
} }) };`;

async function abrirCom({ detector = true, ...op } = {}){
  const pedidos = [];
  const app = await abrir(srv.url, { largura: 390, altura: 844, antes: CAMERA, ...op, preparar: async p => {
    await p.context().route(/@mediapipe|mediapipe-models/, r => { pedidos.push(r.request().url());
      if (detector && /vision_bundle/.test(r.request().url())) return r.fulfill({ body: DETECTOR, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'text/javascript' } });
      return r.abort(); });
  } });
  return { ...app, pedidos };
}
const vertical = async p => { if (await p.locator('[data-act="formato"][data-f="9:16"]').getAttribute('aria-pressed') !== 'true') await p.keyboard.press('a'); };
async function circulo(p){ await vertical(p); await p.keyboard.press('w'); await p.waitForTimeout(900); await p.click('#bCam'); await p.click('#segForma [data-forma="circ"]'); await p.keyboard.press('Escape'); await p.waitForTimeout(2500); }
const mover = (p, r) => p.evaluate(r => { window.__rosto = r; }, r);
// Centro e lado do vermelho dentro da área pintada da câmera, em frações do círculo.
const rosto = (p, seletor = '#cCam') => p.evaluate(sel => {
  const c = document.querySelector(sel), w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data;
  let x0 = w, x1 = 0, y0 = h, y1 = 0, n = 0, sx = 0, sy = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){ const i = (y * w + x) * 4; if (d[i + 3] < 200) continue;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); if (d[i] > 180 && d[i + 1] < 60 && d[i + 2] < 60){ n++; sx += x; sy += y; } }
  return n ? { x: (sx / n - x0) / (x1 - x0), y: (sy / n - y0) / (y1 - y0), lado: Math.sqrt(n) / (x1 - x0) } : null;
}, seletor);
const noMeio = r => r && Math.abs(r.x - .5) < .1 && Math.abs(r.y - .5) < .13;

test('o rosto embaixo na imagem fica no meio do círculo e continua lá quando se desloca', async () => {
  const app = await abrirCom();
  try {
    const p = app.pagina; await circulo(p);
    const a = await rosto(p); assert.ok(noMeio(a), `o rosto deveria estar no meio: ${JSON.stringify(a)}`);
    await mover(p, { x: 230, y: 500, h: 240 }); await p.waitForTimeout(2500);
    const b = await rosto(p); assert.ok(noMeio(b), `o rosto deslocado deveria voltar ao meio: ${JSON.stringify(b)}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('a tremida pequena não move o recorte, e sem rosto ele fica onde estava', async () => {
  const app = await abrirCom();
  try {
    const p = app.pagina; await circulo(p);
    const a = await rosto(p);
    await mover(p, { x: 372, y: 1000, h: 240 }); await p.waitForTimeout(1500);
    const b = await rosto(p), lado = a.lado / 240; // quanto vale um pixel da câmera no círculo
    assert.ok(Math.abs(Math.abs(b.x - a.x) - 12 * lado) < .008, `o recorte não deveria seguir a tremida: ${JSON.stringify([a, b])}`);
    await mover(p, null); await p.waitForTimeout(1500);
    await mover(p, { x: 372, y: 1000, h: 240 }); await p.waitForTimeout(60);
    const c = await rosto(p); assert.ok(c && Math.abs(c.x - b.x) < .01 && Math.abs(c.y - b.y) < .01, `sem rosto, o recorte deveria esperar no lugar: ${JSON.stringify([b, c])}`);
  } finally { await app.fechar(); }
});

test('gravando, o rosto segue no meio e o zoom não muda', async () => {
  const app = await abrirCom();
  try {
    const p = app.pagina; await circulo(p);
    const a = await rosto(p); let b;
    await gravar(p, .3, async () => { await mover(p, { x: 300, y: 700, h: 300 }); await p.waitForTimeout(2500); b = await rosto(p); });
    assert.ok(noMeio(b), `o rosto deveria seguir no meio: ${JSON.stringify(b)}`);
    assert.ok(Math.abs(b.lado / a.lado - 300 / 240) < .06, `o zoom mudou durante a gravação: ${JSON.stringify([a, b])}`);
  } finally { await app.fechar(); }
});

test('no vídeo contínuo, a câmera encolhe até o rosto, sem corte ao chegar', async () => {
  const app = await abrirCom();
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(900);
    await p.click('#bAula'); await p.click('#pAula [data-act="export"]'); await p.fill('#taJson', CONTINUA); await p.click('[data-act="jsonApply"]'); await p.waitForTimeout(2500);
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1500);
    const cheia = await rosto(p); assert.ok(cheia.y > .7, `na tela cheia o recorte não se move: ${JSON.stringify(cheia)}`);
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(950);
    const a = await rosto(p); assert.ok(noMeio(a), `o rosto deveria chegar no meio do círculo: ${JSON.stringify(a)}`);
    await p.click('#bCam'); assert.strictEqual(await p.locator('#segForma').isVisible(), false, 'no contínuo não há formato para escolher');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('a chave desliga, fica guardada, e o detector só é pedido no círculo', async () => {
  const app = await abrirCom();
  try {
    const p = app.pagina;
    await vertical(p); await p.keyboard.press('w'); await p.waitForTimeout(1000);
    await p.click('#bCam'); assert.strictEqual(await p.locator('#bEstab').isVisible(), false, 'no retângulo a chave não aparece');
    assert.deepStrictEqual(app.pedidos, [], 'no retângulo nada é baixado');
    await p.click('#segForma [data-forma="circ"]'); await p.waitForTimeout(1500);
    assert.strictEqual(await p.locator('#bEstab').getAttribute('aria-pressed'), 'true', 'já vem ligado');
    assert.ok(app.pedidos.length > 0, 'no círculo o detector é pedido');
    await p.click('#bEstab'); await p.waitForTimeout(600);
    const a = await rosto(p); assert.ok(!a || a.y > .7, `desligado, o recorte é o fixo: ${JSON.stringify(a)}`);
    await p.reload(); await p.waitForFunction(() => document.querySelector('#status').textContent.length > 0); app.pedidos.length = 0;
    await p.keyboard.press('w'); await p.waitForTimeout(1500);
    assert.strictEqual(await p.locator('#bEstab').getAttribute('aria-pressed'), 'false');
    assert.deepStrictEqual(app.pedidos, [], 'desligado, nada é baixado');
  } finally { await app.fechar(); }
});

test('sem internet, o círculo fica parado, com um aviso, e a câmera funciona', async () => {
  const app = await abrirCom({ detector: false });
  try {
    const p = app.pagina; await circulo(p);
    assert.match(await p.locator('#toast').textContent(), /estabilizador não carregou/);
    const a = await rosto(p); assert.ok(!a || a.y > .7);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
