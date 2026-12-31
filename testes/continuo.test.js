// Critérios do #90: numa gravação só a câmera vai da tela inteira para o canto e volta, a questão sobe
// para o quadro sem sumir, o gabarito acende num toque e voltar desfaz o movimento.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { servir, abrir, salvarDaPrevia, duracaoMvhd } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());
const AULA = fs.readFileSync(path.join(__dirname, '..', 'docs', 'exemplo-continuo.json'), 'utf8');

async function carregar(p, texto = AULA){
  await p.click('#bAula'); await p.click('#pAula [data-act="export"]');
  await p.fill('#taJson', texto); await p.click('[data-act="jsonApply"]');
  await p.waitForSelector('#mJson.on', { state: 'detached', timeout: 5000 }).catch(() => {});
  await p.waitForTimeout(400);
}
const onde = p => p.locator('#status').textContent();
const avancar = async p => { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1300); };
const voltar = async p => { await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(1300); };
// O modo que se vê: a câmera ocupa o alto da tela (tela ou cartão) ou só o círculo embaixo (quadro),
// e se há cartão desenhado.
const modo = p => p.evaluate(() => {
  const cam = document.querySelector('#cCam'), a = (x, y) => cam.getContext('2d').getImageData(Math.round(cam.width * x), Math.round(cam.height * y), 1, 1).data[3] > 200;
  if (!a(.5, .05)) return a(.19, .87) ? 'quadro' : 'sem câmera';
  return getComputedStyle(document.querySelector('#cMain')).visibility === 'hidden' ? 'tela' : 'cartao';
});
// Cores das caixas CERTO e ERRADO, contando pixels verdes e vermelhos cheios no quadro.
const acesas = p => p.evaluate(() => {
  const c = document.querySelector('#cMain'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let verde = 0, vermelho = 0;
  for (let i = 0; i < d.length; i += 4){ if (d[i + 3] < 240) continue;
    if (Math.abs(d[i] - 21) < 8 && Math.abs(d[i + 1] - 128) < 8 && Math.abs(d[i + 2] - 61) < 8) verde++;
    if (Math.abs(d[i] - 217) < 8 && Math.abs(d[i + 1] - 45) < 8 && Math.abs(d[i + 2] - 32) < 8) vermelho++; }
  return { verde, vermelho };
});

test('cada cena põe a câmera no seu lugar, e voltar desfaz', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(1500);
    await carregar(p);
    assert.strictEqual(await p.locator('[data-act="formato"][data-f="9:16"]').getAttribute('aria-pressed'), 'true', 'a aula contínua abre no 9:16');
    const vistos = [await modo(p)];
    for (let i = 0; i < 2; i++){ await avancar(p); vistos.push(await modo(p)); }
    await avancar(p); await avancar(p); vistos.push(await modo(p)); // o destaque e a cena final
    assert.deepStrictEqual(vistos, ['tela', 'cartao', 'quadro', 'cartao']);
    await voltar(p); assert.strictEqual(await modo(p), 'quadro');
    await voltar(p); await voltar(p); assert.strictEqual(await modo(p), 'cartao');
    await voltar(p); assert.strictEqual(await modo(p), 'tela');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('o gabarito só acende no toque, na cor da resposta da aula', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await carregar(p);
    for (let i = 0; i < 4; i++) await avancar(p);
    assert.deepStrictEqual(await acesas(p), { verde: 0, vermelho: 0 }, 'o gabarito apareceu antes do toque');
    await avancar(p);
    const a = await acesas(p); assert.ok(a.vermelho > 500 && a.verde === 0, `só ERRADO deveria acender: ${JSON.stringify(a)}`);
    await voltar(p); assert.deepStrictEqual(await acesas(p), { verde: 0, vermelho: 0 }, 'voltar deveria apagar');
    await carregar(p, AULA.replace('"resposta": "errado"', '"resposta": "certo"'));
    for (let i = 0; i < 4; i++) await avancar(p);
    assert.match(await onde(p), /Cena 4\/4/, 'os toques não chegaram à cena do gabarito');
    await avancar(p);
    const b = await acesas(p); assert.ok(b.verde > 500 && b.vermelho === 0, `só CERTO deveria acender: ${JSON.stringify(b)}`);
  } finally { await app.fechar(); }
});

// Grava a passagem e olha quadros do vídeo: a altura em que a câmera começa na coluna do meio.
test('o movimento sai no vídeo gravado, numa gravação só, com a duração certa', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(1500);
    await carregar(p);
    await avancar(p); // na questão sobre o rosto
    await p.keyboard.press('g'); await p.waitForFunction(() => document.body.classList.contains('gravando'), null, { timeout: 15000 });
    await p.waitForTimeout(800);
    await p.keyboard.press('ArrowRight'); // para o quadro, gravando
    await p.waitForTimeout(350);
    assert.ok(await p.locator('#cCont').isVisible(), 'a tela deveria estar animando a passagem');
    await p.waitForTimeout(1500);
    await p.keyboard.press('g');
    const { bytes } = await salvarDaPrevia(p);
    const dur = duracaoMvhd(bytes); assert.ok(dur > 2 && dur < 6, `duração no cabeçalho: ${dur}`);
    const quadros = await p.evaluate(async b64 => {
      const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
      await new Promise((ok, erro) => { v.onloadeddata = ok; v.onerror = () => erro(new Error('vídeo não abriu')); });
      const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const x = c.getContext('2d'), saida = [];
      // a câmera simulada é verde; o quadro-negro é um verde muito escuro
      for (let t = .1; t < v.duration - .05; t += .08){
        v.currentTime = t; await new Promise(ok => { v.onseeked = ok; }); x.drawImage(v, 0, 0);
        const cam = (px, py) => x.getImageData(Math.round(c.width * px), Math.round(c.height * py), 1, 1).data[1] > 90;
        saida.push({ topo: cam(.5, .04), lado: cam(.98, .5), circulo: cam(.19, .87) });
      }
      return saida;
    }, Buffer.from(bytes).toString('base64'));
    const primeiro = quadros[0], ultimo = quadros[quadros.length - 1];
    assert.ok(primeiro.topo && primeiro.lado, 'o vídeo deveria começar com a câmera na tela inteira');
    assert.ok(!ultimo.topo && !ultimo.lado && ultimo.circulo, 'o vídeo deveria terminar com a câmera no círculo');
    assert.ok(quadros.some(q => q.topo !== q.lado) || quadros.some(q => !q.topo && q.circulo), 'faltou o meio do caminho');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('com a redução de movimento, a troca é direta', async () => {
  const app = await abrir(srv.url, { preparar: p => p.emulateMedia({ reducedMotion: 'reduce' }) });
  try {
    const p = app.pagina;
    await carregar(p); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(100);
    assert.strictEqual(await p.locator('#cCont').isVisible(), false);
  } finally { await app.fechar(); }
});

test('a aula que não pede vídeo contínuo fica como antes, e o campo errado avisa', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await carregar(p, AULA.replace('"video": "continuo", ', ''));
    assert.strictEqual(await p.evaluate(() => document.body.classList.contains('sem-cartao') || document.body.classList.contains('cartao')), false);
    await carregar(p, AULA.replace('"camera": "tela"', '"camera": "lado"'));
    assert.match(await p.locator('#toast').textContent(), /câmera "lado" não existe/);
  } finally { await app.fechar(); }
});

test('na subida para o quadro, o texto da questão não some em nenhum instante', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(1500);
    await carregar(p); await avancar(p);
    // a passagem fica lenta para o teste ver todos os instantes dela, e não só os que a máquina pegar
    await p.evaluate(() => { window.Continuo.DUR = 5000; });
    // em cada quadro da animação, conta os pixels quase brancos (o giz do texto; a câmera simulada é verde)
    await p.evaluate(() => {
      window.__claros = [];
      const medir = () => {
        const c = document.querySelector('#cCont');
        if (!c.hidden){ const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
          for (let i = 0; i < d.length; i += 4) if (d[i] > 150 && d[i + 1] > 150 && d[i + 2] > 130) n++; window.__claros.push(n); }
        if (window.__claros.length < 600) requestAnimationFrame(medir);
      };
      requestAnimationFrame(medir);
    });
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(6000);
    const claros = await p.evaluate(() => window.__claros);
    assert.ok(claros.length > 40, `quadros medidos: ${claros.length}`);
    assert.ok(Math.min(...claros) > claros[0] * .2, `o texto sumiu no caminho: ${claros.join(' ')}`);
  } finally { await app.fechar(); }
});

// O vídeo deitado (#97): o mesmo vídeo contínuo no 16:9, com o cartão à direita e o professor à esquerda.
async function deitado(p){
  await carregar(p);
  await p.keyboard.press('a'); await p.waitForTimeout(1300);
  assert.strictEqual(await p.locator('[data-act="formato"][data-f="16:9"]').getAttribute('aria-pressed'), 'true');
}
// Onde o quadro está na tela: nada (tela), o cartão à direita, ou o quadro inteiro com a câmera no círculo.
const modoDeitado = p => p.evaluate(() => {
  const cam = document.querySelector('#cCam'), a = (x, y) => cam.getContext('2d').getImageData(Math.round(cam.width * x), Math.round(cam.height * y), 1, 1).data[3] > 200;
  const main = document.querySelector('#cMain'), palco = document.querySelector('#stage');
  if (!a(.5, .05)) return a(.1, .83) ? 'quadro' : 'sem câmera';
  if (getComputedStyle(main).visibility === 'hidden') return 'tela';
  return main.offsetLeft > palco.clientWidth * .45 ? 'cartão à direita' : 'cartão no meio';
});

test('no 16:9 a câmera também muda a cada cena, com o cartão à direita, e voltar desfaz', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(1500);
    await deitado(p);
    const vistos = [await modoDeitado(p)];
    await avancar(p); vistos.push(await modoDeitado(p));
    assert.match(await onde(p), /passo 3\/3/, 'a questão deveria chegar inteira');
    assert.strictEqual(await p.locator('#alcaCartao').isVisible(), false, 'no 16:9 o cartão tem lugar fixo');
    await avancar(p); vistos.push(await modoDeitado(p));
    await avancar(p); await avancar(p); vistos.push(await modoDeitado(p));
    assert.deepStrictEqual(vistos, ['tela', 'cartão à direita', 'quadro', 'cartão à direita']);
    await voltar(p); await voltar(p); await voltar(p); assert.strictEqual(await modoDeitado(p), 'cartão à direita');
    await voltar(p); assert.strictEqual(await modoDeitado(p), 'tela');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('no 16:9 o movimento sai no vídeo gravado, sem o apagador, com a duração certa', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(1500);
    await deitado(p); await avancar(p);
    await p.keyboard.press('g'); await p.waitForFunction(() => document.body.classList.contains('gravando'), null, { timeout: 15000 });
    await p.waitForTimeout(800);
    await p.keyboard.press('ArrowRight');
    await p.waitForTimeout(350);
    assert.ok(await p.locator('#cCont').isVisible(), 'a tela deveria estar animando a passagem');
    await p.waitForTimeout(1500);
    await p.keyboard.press('g');
    const { bytes } = await salvarDaPrevia(p);
    const dur = duracaoMvhd(bytes); assert.ok(dur > 2 && dur < 6, `duração no cabeçalho: ${dur}`);
    const q = await p.evaluate(async b64 => {
      const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
      await new Promise((ok, erro) => { v.onloadeddata = ok; v.onerror = () => erro(new Error('vídeo não abriu')); });
      const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const x = c.getContext('2d');
      const olhar = async t => {
        v.currentTime = t; await new Promise(ok => { v.onseeked = ok; }); x.drawImage(v, 0, 0);
        const cam = (px, py) => x.getImageData(Math.round(c.width * px), Math.round(c.height * py), 1, 1).data[1] > 90;
        return { topo: cam(.5, .04), esquerda: cam(.2, .4), cartao: !cam(.72, .2), circulo: cam(.1, .83) };
      };
      return { largo: v.videoWidth > v.videoHeight, primeiro: await olhar(.1), ultimo: await olhar(v.duration - .1) };
    }, Buffer.from(bytes).toString('base64'));
    assert.ok(q.largo, 'o vídeo deveria sair deitado');
    assert.deepStrictEqual(q.primeiro, { topo: true, esquerda: true, cartao: true, circulo: true }, 'o começo deveria ter a câmera cheia e o cartão à direita');
    assert.ok(!q.ultimo.topo && !q.ultimo.esquerda && q.ultimo.circulo, `o fim deveria ter o quadro e o círculo: ${JSON.stringify(q.ultimo)}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('no 16:9 a dinamite aparece inteira, dentro do vídeo', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await carregar(p, AULA.replace('{ "tipo": "gabarito", "resposta": "errado" }', '{ "tipo": "dinamite", "segundos": 5, "resposta": "Errado" }'));
    await p.keyboard.press('a'); await p.waitForTimeout(1300);
    for (let i = 0; i < 4; i++) await avancar(p);
    assert.match(await onde(p), /Cena 4\/4/);
    const d = await p.evaluate(() => {
      const c = document.querySelector('#cDin'), x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let topo = 0, base = 0, todos = 0;
      for (let i = 3, n = 0; i < x.length; i += 4, n++){ if (x[i] < 200) continue; todos++; const l = Math.floor(n / c.width); if (l < 2) topo++; if (l > c.height - 3) base++; }
      return { topo, base, todos };
    });
    assert.ok(d.todos > 500, `a dinamite não foi desenhada: ${JSON.stringify(d)}`);
    assert.deepStrictEqual([d.topo, d.base], [0, 0], 'a dinamite está cortada pela borda do vídeo');
  } finally { await app.fechar(); }
});
