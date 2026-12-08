// Critérios do #25: um segundo aparelho vira mesa digitalizadora do quadro, por WebRTC direto na rede
// local e pareamento por QR code. Duas páginas fazem os dois aparelhos. A câmera simulada do Chromium
// não mostra QR, então o leitor (jsQR, que o app pede ao CDN) é trocado por um que devolve o código
// que o teste leu da tela da mesa. O gerador de QR é o de verdade, servido do node_modules.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { servir, abrir, gravar, corDaTela, duracaoMvhd, salvarDaPrevia, pngSolido, fazerZip, abrirArquivo, pixelsMagenta } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const QR_LIB = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';
const LEITOR = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
// Antes do app: guarda a configuração de cada conexão WebRTC criada e tira o leitor de QR nativo,
// para o app usar o jsQR (trocado nos testes).
const ESPIAO = `(() => {
  window.__pcs = []; const Orig = window.RTCPeerConnection;
  window.RTCPeerConnection = function(cfg){ window.__pcs.push(JSON.parse(JSON.stringify(cfg || {}))); return new Orig(cfg); };
  window.RTCPeerConnection.prototype = Orig.prototype;
  delete window.BarcodeDetector;
})();`;
async function rotas(pagina, pedidos){
  // expressão regular: o padrão em texto (glob) não casou com estes endereços
  await pagina.context().route(/cdn\.jsdelivr\.net\/npm\/qrcode-generator@1\.4\.4\/qrcode\.js$/, r => r.fulfill({ path: path.join(__dirname, '..', 'node_modules', 'qrcode-generator', 'qrcode.js'), contentType: 'text/javascript' }));
  await pagina.context().route(/cdn\.jsdelivr\.net\/npm\/jsqr@1\.4\.0\/dist\/jsQR\.js$/, r => r.fulfill({ body: 'window.jsQR = () => window.__qrFalso ? { data: window.__qrFalso } : null;', contentType: 'text/javascript' }));
  if (pedidos) pagina.on('request', q => pedidos.push(q.url()));
}

// Pareia como o professor: toca em Mesa no quadro, abre na mesa o link do QR e mostra à câmera do
// quadro o QR que a mesa exibe. Devolve as duas páginas conectadas.
async function parear(opcoes = {}){
  const pedidos = [], abertas = [];
  try {
    const quadro = await abrir(srv.url, { antes: ESPIAO, preparar: pg => rotas(pg, pedidos) }); abertas.push(quadro);
    await quadro.pagina.click('#bMesa');
    await quadro.pagina.waitForSelector('#mesaQR[data-codigo]', { timeout: 15000 });
    const link = await quadro.pagina.getAttribute('#mesaQR', 'data-codigo');
    assert.match(link, /index\.html#mesa=/);
    const mesa = await abrir(link, { antes: ESPIAO, preparar: pg => rotas(pg, pedidos), ...opcoes }); abertas.push(mesa);
    await mesa.pagina.waitForSelector('#mesaQR[data-codigo^="mesa:"]', { timeout: 15000 });
    const resposta = await mesa.pagina.getAttribute('#mesaQR', 'data-codigo');
    await quadro.pagina.evaluate(r => { window.__qrFalso = r; }, resposta);
    await quadro.pagina.waitForFunction(() => document.querySelector('#bMesa').getAttribute('aria-pressed') === 'true', null, { timeout: 15000 });
    await mesa.pagina.waitForFunction(() => /\d+ ms/.test(document.querySelector('#status').textContent), null, { timeout: 15000 });
    return { quadro, mesa, pedidos, fechar: async () => { await mesa.fechar().catch(() => {}); await quadro.fechar(); } };
  } catch (err){ for (const a of abertas) await a.fechar().catch(() => {}); throw err; } // sem isso os navegadores ficam abertos e a bateria trava
}

// Traço horizontal no meio do quadro, de 30% a 70% da largura, na página dada.
async function riscar(pagina){
  const r = await pagina.locator('#cDraw').boundingBox();
  await pagina.mouse.move(r.x + r.width * .3, r.y + r.height * .5); await pagina.mouse.down();
  await pagina.mouse.move(r.x + r.width * .7, r.y + r.height * .5, { steps: 16 }); await pagina.mouse.up();
}
const amarelo = c => c[0] > 150 && c[1] > 120 && c[2] < c[0] - 50;

test('sem tocar em Mesa, nada muda: nenhuma conexão WebRTC e nada pedido ao CDN do QR', async () => {
  const pedidos = [];
  const app = await abrir(srv.url, { antes: ESPIAO, preparar: pg => rotas(pg, pedidos) });
  try {
    await app.pagina.keyboard.press('ArrowRight'); await app.pagina.waitForTimeout(800);
    assert.deepStrictEqual(await app.pagina.evaluate(() => window.__pcs), []);
    assert.deepStrictEqual(pedidos.filter(u => u.startsWith('https://cdn.jsdelivr.net/npm/qrcode') || u.startsWith('https://cdn.jsdelivr.net/npm/jsqr')), []);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('os dois QR codes conectam os aparelhos pela rede local, sem servidor de fora', async () => {
  const par = await parear();
  try {
    for (const lado of [par.quadro, par.mesa]){
      const cfgs = await lado.pagina.evaluate(() => window.__pcs);
      assert.ok(cfgs.length >= 1);
      assert.ok(cfgs.every(c => Array.isArray(c.iceServers) && c.iceServers.length === 0), `iceServers precisa ser vazio: ${JSON.stringify(cfgs)}`);
    }
    const fora = par.pedidos.filter(u => !/^https?:\/\/127\.0\.0\.1[:/]/.test(u) && u !== QR_LIB && u !== LEITOR && !/fonts\.(googleapis|gstatic)\.com/.test(u));
    assert.deepStrictEqual(fora, [], 'nenhum pedido pode sair da rede local além das bibliotecas do QR');
    assert.deepStrictEqual(par.quadro.erros, []); assert.deepStrictEqual(par.mesa.erros, []);
  } finally { await par.fechar(); }
});

test('o traço feito na mesa aparece no quadro, com a cor escolhida, e entra na gravação', async () => {
  const par = await parear();
  try {
    const q = par.quadro.pagina, m = par.mesa.pagina;
    await m.keyboard.press('2'); // amarelo
    await riscar(m);
    await q.waitForTimeout(500);
    const r = await q.locator('#cDraw').boundingBox();
    const tela = await corDaTela(q, r.x + r.width * .45, r.y + r.height * .5 - 2, r.width * .1, 4);
    assert.ok(amarelo(tela), `o traço amarelo da mesa deveria aparecer no quadro: ${tela}`);
    const { bytes } = await gravar(q, 2);
    const cor = await q.evaluate(async b64 => {
      const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
      await new Promise((ok, erro) => { v.onloadeddata = ok; v.onerror = () => erro(new Error('vídeo não abriu')); });
      v.currentTime = 1; await new Promise(ok => { v.onseeked = ok; });
      const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const x = c.getContext('2d'); x.drawImage(v, 0, 0);
      const d = x.getImageData(c.width * .45, c.height * .5 - 6, c.width * .1, 12).data, mx = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) mx[k] = Math.max(mx[k], d[i + k]);
      return mx;
    }, Buffer.from(bytes).toString('base64'));
    assert.ok(amarelo(cor), `o traço da mesa deveria entrar no vídeo: ${cor}`);
    assert.deepStrictEqual(par.quadro.erros, []); assert.deepStrictEqual(par.mesa.erros, []);
  } finally { await par.fechar(); }
});

test('a mesa mostra o mesmo passo do quadro e a latência, que fica fora do vídeo', async () => {
  const par = await parear();
  try {
    const q = par.quadro.pagina, m = par.mesa.pagina;
    await q.keyboard.press('ArrowRight'); await q.keyboard.press('ArrowRight');
    const doQuadro = (await q.textContent('#status')).match(/passo \d+\/\d+/)[0];
    await m.waitForFunction(p => document.querySelector('#status').textContent.includes(p), doQuadro, { timeout: 5000 });
    assert.match(await m.textContent('#status'), /^Mesa · \d+ ms · Cena 1\/\d+ · passo 2\//);
    assert.strictEqual(await m.evaluate(() => !!document.querySelector('#stage #status')), false, 'a latência fica na barra, fora do palco');
    assert.deepStrictEqual(par.quadro.erros, []); assert.deepStrictEqual(par.mesa.erros, []);
  } finally { await par.fechar(); }
});

test('se a mesa sair no meio da gravação, o quadro avisa, segue gravando e aceita a própria caneta', async () => {
  const par = await parear();
  try {
    const q = par.quadro.pagina;
    await q.keyboard.press('g');
    await q.waitForFunction(() => document.body.classList.contains('gravando'), null, { timeout: 15000 });
    await q.waitForTimeout(1000);
    await par.mesa.fechar();
    await q.waitForFunction(() => /mesa saiu/i.test(document.querySelector('#toast').textContent), null, { timeout: 20000 });
    assert.strictEqual(await q.evaluate(() => document.body.classList.contains('gravando')), true, 'a gravação continua');
    await q.keyboard.press('2'); await riscar(q); await q.waitForTimeout(300);
    const r = await q.locator('#cDraw').boundingBox();
    assert.ok(amarelo(await corDaTela(q, r.x + r.width * .45, r.y + r.height * .5 - 2, r.width * .1, 4)), 'a caneta do quadro continua');
    await q.keyboard.press('g');
    const { bytes } = await salvarDaPrevia(q);
    assert.ok(duracaoMvhd(bytes) >= 1.5, `o vídeo sai inteiro: ${duracaoMvhd(bytes)} s`);
    assert.deepStrictEqual(par.quadro.erros, []);
  } finally { await par.fechar(); }
});

// Critérios do #26: a mesa pareada serve de controle remoto dos passos.
const passoDe = async p => ((await p.textContent('#status')).match(/passo \d+\/\d+/) || [''])[0];
const visivel = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; }, sel);

test('controle remoto: os botões da mesa avançam e voltam o passo do quadro', async () => {
  const par = await parear();
  try {
    const q = par.quadro.pagina, m = par.mesa.pagina;
    assert.strictEqual(await visivel(m, '#gNav [data-act=next]'), true, 'na mesa conectada o botão de avançar aparece');
    await m.click('#gNav [data-act=next]'); await q.waitForTimeout(250); await m.click('#gNav [data-act=next]');
    await q.waitForFunction(() => /passo 2\//.test(document.querySelector('#status').textContent), null, { timeout: 5000 });
    await m.waitForFunction(() => /passo 2\//.test(document.querySelector('#status').textContent), null, { timeout: 5000 });
    await m.click('#gNav [data-act=prev]');
    await q.waitForFunction(() => /passo 1\//.test(document.querySelector('#status').textContent), null, { timeout: 5000 });
    await m.waitForFunction(() => /passo 1\//.test(document.querySelector('#status').textContent), null, { timeout: 5000 });
    assert.deepStrictEqual(par.quadro.erros, []); assert.deepStrictEqual(par.mesa.erros, []);
  } finally { await par.fechar(); }
});

test('controle remoto: a mesa mostra o passo e o total do quadro quando ele muda por outro meio', async () => {
  const par = await parear();
  try {
    const q = par.quadro.pagina, m = par.mesa.pagina;
    for (let i = 0; i < 3; i++) await q.keyboard.press('ArrowRight');
    const doQuadro = await passoDe(q);
    assert.match(doQuadro, /passo 3\/\d+/);
    await m.waitForFunction(p => document.querySelector('#status').textContent.includes(p), doQuadro, { timeout: 5000 });
    assert.deepStrictEqual(par.quadro.erros, []); assert.deepStrictEqual(par.mesa.erros, []);
  } finally { await par.fechar(); }
});

test('controle remoto: sem conexão, a mesa não mostra os botões de passo', async () => {
  const mesa = await abrir(srv.url + '#mesa=x~a~b~c', { antes: ESPIAO, preparar: pg => rotas(pg, []) });
  try {
    await mesa.pagina.waitForTimeout(800);
    assert.strictEqual(await mesa.pagina.evaluate(() => document.body.classList.contains('mesa')), true);
    assert.strictEqual(await visivel(mesa.pagina, '#gNav [data-act=next]'), false);
    assert.strictEqual(await visivel(mesa.pagina, '#gNav [data-act=prev]'), false);
  } finally { await mesa.fechar(); }
});

test('controle remoto: no celular em pé, o passo e o total cabem na barra da mesa sem corte', async () => {
  const par = await parear({ largura: 400, altura: 860 });
  try {
    const m = par.mesa.pagina;
    await par.quadro.pagina.keyboard.press('ArrowRight');
    await m.waitForFunction(() => /Cena 1\/\d+ · 1\/\d+$/.test(document.querySelector('#status').textContent), null, { timeout: 5000 });
    const corte = await m.evaluate(() => { const e = document.querySelector('#status'); return e.scrollWidth - e.clientWidth; });
    assert.ok(corte <= 1, `o status da mesa não pode ser cortado (${corte} px a mais): ${await m.textContent('#status')}`);
    assert.deepStrictEqual(par.quadro.erros, []); assert.deepStrictEqual(par.mesa.erros, []);
  } finally { await par.fechar(); }
});

// #74: a imagem da aula aberta pelo .zip no quadro chega à mesa pelo canal de dados, em pedaços.
// O PNG tem ruído para passar de um pedaço e provar que a mesa remonta a figura inteira.
test('a imagem da aula do .zip aparece também na mesa', async () => {
  const par = await parear();
  try {
    const q = par.quadro.pagina, m = par.mesa.pagina;
    const aula = { meta: { titulo: 'Aula com imagem' }, cenas: [{ id: 'figura', titulo: 'Olhe a figura', passos: [{ tipo: 'item', texto: 'Antes da figura.' }, { tipo: 'imagem', arquivo: 'imagens/figura.png', alt: 'Um quadrado magenta' }] }] };
    const png = pngSolido(400, 300, [235, 30, 235], { ruido: 40 });
    assert.ok(png.length > 48000, `o PNG de teste precisa passar de um pedaço (${png.length} bytes)`);
    await abrirArquivo(q, 'aula.zip', fazerZip({ 'aula.json': JSON.stringify(aula), 'imagens/figura.png': png }));
    await m.waitForFunction(() => document.querySelector('#nomeAula').textContent === 'Aula com imagem', null, { timeout: 10000 });
    for (let i = 0; i < 2; i++){ await q.keyboard.press('ArrowRight'); await q.waitForTimeout(700); }
    await m.waitForFunction(() => /2\/2/.test(document.querySelector('#status').textContent), null, { timeout: 5000 });
    let n = 0; for (let t = 0; t < 20 && n <= 5000; t++){ await m.waitForTimeout(300); n = await pixelsMagenta(m); }
    assert.ok(n > 5000, `a imagem não apareceu na mesa (${n} pixels)`);
    assert.ok(await pixelsMagenta(q) > 5000, 'a imagem não apareceu no quadro');
    // a aula seguinte, num .json solto que pede o mesmo nome de figura, mostra a moldura também na mesa
    await abrirArquivo(q, 'aula.json', Buffer.from(JSON.stringify({ ...aula, meta: { titulo: 'Sem a figura' } })));
    await m.waitForFunction(() => document.querySelector('#nomeAula').textContent === 'Sem a figura', null, { timeout: 10000 });
    for (let i = 0; i < 2; i++){ await q.keyboard.press('ArrowRight'); await q.waitForTimeout(700); }
    await m.waitForFunction(() => /2\/2/.test(document.querySelector('#status').textContent), null, { timeout: 5000 });
    await m.waitForTimeout(1200);
    assert.strictEqual(await pixelsMagenta(m), 0, 'a figura da aula anterior ficou na mesa');
    assert.deepStrictEqual(par.quadro.erros, []); assert.deepStrictEqual(par.mesa.erros, []);
  } finally { await par.fechar(); }
});

// #77: enquanto uma figura grande vai para a mesa, o passo chega à mesa sem esperar o fim do envio.
test('o passo chega à mesa enquanto uma figura grande ainda está a caminho', async () => {
  const par = await parear();
  try {
    const q = par.quadro.pagina, m = par.mesa.pagina;
    const aula = { meta: { titulo: 'Figura grande' }, cenas: [{ id: 'f', titulo: 'Figura', passos: [{ tipo: 'item', texto: 'Um.' }, { tipo: 'item', texto: 'Dois.' }, { tipo: 'imagem', arquivo: 'imagens/grande.png', alt: 'grande' }] }] };
    const png = pngSolido(1800, 1500, [235, 30, 235], { ruido: 250 });
    await abrirArquivo(q, 'aula.zip', fazerZip({ 'aula.json': JSON.stringify(aula), 'imagens/grande.png': png }));
    await m.waitForFunction(() => document.querySelector('#nomeAula').textContent === 'Figura grande', null, { timeout: 10000 });
    const t0 = Date.now();
    await q.keyboard.press('ArrowRight');
    await m.waitForFunction(() => /1\/3/.test(document.querySelector('#status').textContent), null, { timeout: 10000 });
    const ms = Date.now() - t0;
    console.log(`# passo na mesa em ${ms} ms, figura de ${(png.length / 1048576).toFixed(1)} MB`);
    assert.ok(ms < 120, `o passo levou ${ms} ms para chegar à mesa, com a figura de ${(png.length / 1048576).toFixed(1)} MB a caminho`);
    assert.deepStrictEqual(par.quadro.erros, []); assert.deepStrictEqual(par.mesa.erros, []);
  } finally { await par.fechar(); }
});
