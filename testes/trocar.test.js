// Critérios do #41: no celular, gravando, um botão na base troca entre a câmera da frente e a de trás;
// o vídeo segue inteiro e mostra a câmera nova; a de trás entra sem espelhar.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir, duracaoMvhd } = require('./apoio');
const fs = require('node:fs');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

// Celular simulado: câmeras da frente (verdes) e de trás (vermelha a principal, azul a de zoom), só uma
// aberta por vez, como no Android. Pedir um lado (facingMode exato) abre a primeira câmera daquele lado.
// Cada imagem tem uma faixa branca à esquerda, para ver no vídeo se ela saiu espelhada. O microfone vem de
// um oscilador. Com atraso, a câmera demora a abrir, como num aparelho de verdade.
function celular(cameras, atraso = 0){
  return `(() => {
  const md = navigator.mediaDevices, abertas = [], cams = ${JSON.stringify(cameras)};
  window.__falhar = null;
  window.__vivas = () => abertas.filter(t => t.readyState === 'live').map(t => t.__id).join(',') || null;
  md.enumerateDevices = async () => [...cams.map(id => ({ kind: 'videoinput', deviceId: id, label: '' })), { kind: 'audioinput', deviceId: 'mic', label: '' }];
  md.getUserMedia = async c => {
    if (c.audio && !c.video){ const ac = new AudioContext(), o = ac.createOscillator(), d = ac.createMediaStreamDestination(); o.connect(d); o.start(); return d.stream; }
    const lado = id => id.startsWith('tras') ? 'environment' : 'user';
    const pedeLado = c.video && c.video.facingMode && c.video.facingMode.exact;
    const id = (c.video && c.video.deviceId && c.video.deviceId.exact) || (pedeLado ? cams.find(k => lado(k) === pedeLado) : cams[0]);
    if (!id) throw new DOMException('Sem câmera desse lado', 'OverconstrainedError');
    if (abertas.some(t => t.readyState === 'live') || id === window.__falhar) throw new DOMException('Could not start video source', 'NotReadableError');
    if (${atraso}) await new Promise(ok => setTimeout(ok, ${atraso}));
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 480; const x = cv.getContext('2d');
    setInterval(() => { x.fillStyle = id === 'tras' ? '#c00' : id === 'tras-zoom' ? '#00c' : '#0c0'; x.fillRect(0, 0, 640, 480); x.fillStyle = '#fff'; x.fillRect(0, 0, 290, 120); }, 50);
    const st = cv.captureStream(15), t = st.getVideoTracks()[0], orig = t.getSettings.bind(t);
    t.getSettings = () => ({ ...orig(), deviceId: id, facingMode: lado(id) }); t.__id = id; abertas.push(t);
    return st;
  };
})();`;
}
const DUAS = celular(['frente', 'tras']), UMA = celular(['frente']);
// como o celular do Navegador: duas frontais iguais e duas traseiras (a principal e a de zoom)
const QUATRO = celular(['frente', 'frente2', 'tras', 'tras-zoom']), QUATRO_LENTO = celular(['frente', 'frente2', 'tras', 'tras-zoom'], 1200);

const dentro = (p, sel) => p.evaluate(s => { const el = document.querySelector(s); if (!el) return false; const r = el.getBoundingClientRect();
  return r.width > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth + .5 && r.bottom <= innerHeight + .5; }, sel);
async function comecarGravacao(p){
  await p.keyboard.press('g');
  await p.waitForFunction(() => document.body.classList.contains('gravando'), null, { timeout: 15000 });
}
async function pararGravacao(p){
  const baixou = p.waitForEvent('download', { timeout: 30000 }); await p.keyboard.press('g');
  return fs.readFileSync(await (await baixou).path());
}
// Em cada instante pedido, a cor no alto do vídeo (câmera em tela cheia) e a dos dois lados da faixa branca.
async function quadros(p, bytes, instantes){
  return p.evaluate(async ({ b64, instantes }) => {
    const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
    await new Promise((ok, erro) => { v.onloadeddata = ok; v.onerror = () => erro(new Error('vídeo não abriu')); });
    const c = document.createElement('canvas'), saida = [];
    for (const t of instantes){
      v.currentTime = t; await new Promise(ok => { v.onseeked = ok; });
      c.width = v.videoWidth; c.height = v.videoHeight; const x = c.getContext('2d'); x.drawImage(v, 0, 0);
      const cor = (fx, fy) => [...x.getImageData(Math.round(c.width * fx), Math.round(c.height * fy), 1, 1).data].slice(0, 3);
      saida.push({ centro: cor(.5, .2), esq: cor(.08, .05), dir: cor(.92, .05) });
    }
    return saida;
  }, { b64: Buffer.from(bytes).toString('base64'), instantes });
}
const verde = c => c[1] > 150 && c[0] < 90;
const vermelho = c => c[0] > 150 && c[1] < 90;
const branco = c => c.every(v => v > 200);

for (const w of [360, 390]) test(`no celular de ${w}px gravando, o botão de trocar fica na base e a cena continua legível`, async () => {
  const app = await abrir(srv.url, { largura: w, altura: 800, antes: DUAS });
  try {
    const p = app.pagina;
    assert.strictEqual(await p.isVisible('#bTrocarGrav'), false, 'fora da gravação, a base fica como antes');
    assert.ok(await dentro(p, '#bCam'));
    await p.keyboard.press('w'); await p.waitForTimeout(800);
    await comecarGravacao(p); await p.waitForTimeout(800);
    assert.ok(await dentro(p, '#bTrocarGrav'), 'gravando, o botão de trocar fica na base');
    const r = await p.$eval('#status', el => {
      const cs = getComputedStyle(el), c = document.createElement('canvas').getContext('2d'); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const q = el.getBoundingClientRect();
      const depois = [...document.querySelectorAll('#bar button')].map(b => b.getBoundingClientRect()).filter(b => b.width > 0 && b.left > q.left + 1 && b.top < q.bottom && b.bottom > q.top);
      return { visivel: Math.min(el.clientWidth, Math.min(q.right, ...depois.map(b => b.left)) - q.left), precisa: c.measureText('Cena 1/5').width };
    });
    assert.ok(r.visivel >= r.precisa, `o indicador mostra ${r.visivel}px e "Cena 1/5" precisa de ${r.precisa}px`);
    assert.strictEqual(await p.$eval('#status', el => el.scrollWidth <= el.clientWidth + 1), true, `o indicador não pode ser cortado: "${await p.textContent('#status')}"`);
    const selo = await p.evaluate(() => { const a = document.querySelector('#recDot').getBoundingClientRect(), b = document.querySelector('#topo').getBoundingClientRect(); return a.top >= b.bottom - 1; });
    assert.strictEqual(selo, true, 'o selo do tempo fica abaixo do topo, sem cobrir o botão Aula');
    await pararGravacao(p);
    assert.strictEqual(await p.isVisible('#bTrocarGrav'), false, 'ao parar, o botão some');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('trocar no meio da gravação mostra a outra câmera no vídeo, e a de trás entra sem espelhar', async () => {
  const app = await abrir(srv.url, { largura: 390, altura: 844, antes: DUAS });
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(800);
    await p.keyboard.press('d'); await p.waitForTimeout(800); // câmera em tela cheia: ela ocupa o vídeo inteiro
    assert.strictEqual(await p.getAttribute('#bEspelhar', 'aria-pressed'), 'true', 'a da frente começa espelhada');
    await comecarGravacao(p); await p.waitForTimeout(2000);
    await p.click('#bTrocarGrav'); await p.waitForTimeout(2000);
    assert.strictEqual(await p.evaluate(() => window.__vivas()), 'tras');
    assert.strictEqual(await p.getAttribute('#bEspelhar', 'aria-pressed'), 'false', 'a de trás entra sem espelhar');
    await p.click('#bTrocarGrav'); await p.waitForTimeout(2000);
    assert.strictEqual(await p.evaluate(() => window.__vivas()), 'frente');
    assert.strictEqual(await p.getAttribute('#bEspelhar', 'aria-pressed'), 'true', 'a da frente volta espelhada');
    const bytes = await pararGravacao(p);
    const dur = duracaoMvhd(bytes);
    assert.ok(dur > 5, `o vídeo deveria seguir inteiro (cabeçalho com ${dur}s)`);
    const [antes, durante, depois] = await quadros(p, bytes, [1, 3.2, dur - .5]);
    assert.ok(verde(antes.centro), `antes da troca, a câmera da frente: ${JSON.stringify(antes)}`);
    assert.ok(vermelho(durante.centro), `depois do primeiro toque, a câmera de trás: ${JSON.stringify(durante)}`);
    assert.ok(verde(depois.centro), `depois do segundo toque, a da frente de novo: ${JSON.stringify(depois)}`);
    assert.ok(branco(antes.dir) && !branco(antes.esq), `a da frente sai espelhada: a faixa branca vai para a direita: ${JSON.stringify(antes)}`);
    assert.ok(branco(durante.esq) && !branco(durante.dir), `a de trás sai sem espelho: a faixa branca fica à esquerda: ${JSON.stringify(durante)}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('com uma câmera só, ou com a câmera desligada, o botão de trocar não aparece', async () => {
  let app = await abrir(srv.url, { largura: 390, altura: 844, antes: UMA });
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(800);
    await comecarGravacao(p); await p.waitForTimeout(600);
    assert.strictEqual(await p.isVisible('#bTrocarGrav'), false, 'com uma câmera só');
    await pararGravacao(p);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
  app = await abrir(srv.url, { largura: 390, altura: 844, antes: DUAS });
  try {
    const p = app.pagina;
    await comecarGravacao(p); await p.waitForTimeout(600);
    assert.strictEqual(await p.isVisible('#bTrocarGrav'), false, 'com a câmera desligada');
    await pararGravacao(p);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('se a outra câmera não abre no meio da gravação, a anterior volta, o professor é avisado e o vídeo segue', async () => {
  const app = await abrir(srv.url, { largura: 390, altura: 844, antes: DUAS });
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(800);
    await comecarGravacao(p); await p.waitForTimeout(1500);
    await p.evaluate(() => { window.__falhar = 'tras'; });
    await p.click('#bTrocarGrav'); await p.waitForTimeout(1200);
    assert.match(await p.textContent('#toast'), /Voltei para a anterior/);
    assert.strictEqual(await p.evaluate(() => window.__vivas()), 'frente');
    await p.waitForTimeout(1000);
    const bytes = await pararGravacao(p);
    assert.ok(duracaoMvhd(bytes) > 3, `o vídeo deveria seguir inteiro (cabeçalho com ${duracaoMvhd(bytes)}s)`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('no computador, a tecla I troca a câmera', async () => {
  const app = await abrir(srv.url, { largura: 1366, altura: 768, antes: DUAS });
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(800);
    await p.keyboard.press('i'); await p.waitForTimeout(800);
    assert.strictEqual(await p.evaluate(() => window.__vivas()), 'tras');
    await p.keyboard.press('i'); await p.waitForTimeout(800);
    assert.strictEqual(await p.evaluate(() => window.__vivas()), 'frente');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('num celular com quatro câmeras, um toque vira para trás e outro volta para a frente', async () => {
  const app = await abrir(srv.url, { largura: 390, altura: 844, antes: QUATRO });
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(800);
    await comecarGravacao(p); await p.waitForTimeout(600);
    for (const esperada of ['tras', 'frente', 'tras', 'frente']){
      await p.click('#bTrocarGrav'); await p.waitForTimeout(700);
      assert.strictEqual(await p.evaluate(() => window.__vivas()), esperada, `cada toque deveria virar de lado, para a câmera principal (${esperada})`);
    }
    await pararGravacao(p);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('enquanto a outra câmera abre, o vídeo segura o último quadro em vez de ficar preto', async () => {
  const app = await abrir(srv.url, { largura: 390, altura: 844, antes: QUATRO_LENTO });
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(2000);
    await p.keyboard.press('d'); await p.waitForTimeout(2500); // em tela cheia a câmera reabre com resolução maior
    await comecarGravacao(p); await p.waitForTimeout(2000);
    await p.click('#bTrocarGrav'); await p.waitForTimeout(3000);
    const bytes = await pararGravacao(p);
    const instantes = [2.2, 2.5, 2.8, 3.1, 3.4, 3.7, 4.5];
    const fotos = await quadros(p, bytes, instantes);
    fotos.forEach((f, i) => assert.ok(verde(f.centro) || vermelho(f.centro), `em ${instantes[i]}s a câmera não pode ficar preta: ${JSON.stringify(f.centro)}`));
    assert.ok(vermelho(fotos[fotos.length - 1].centro), 'no fim, a câmera de trás');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
