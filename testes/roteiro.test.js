// Critérios do #35 e do #95: com o roteiro ligado, as falas da aula aparecem num texto corrido no alto da
// tela, junto da lente; ele sobe sozinho ou pela mão, sem depender dos passos, e nunca entra no vídeo.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir, gravar } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const LONGA = ('Esta é uma fala longa de propósito, para conferir que o roteiro divide o texto em trechos que cabem na faixa. ' +
  'O professor lê um trecho, toca para avançar e o trecho seguinte aparece, sem revelar o próximo passo do quadro antes da hora. ' +
  'Só depois do último trecho o avanço volta a revelar os passos, como sempre foi. ' +
  'Assim dá para ler a fala inteira olhando para a lente, sem decorar e sem outro aparelho do lado.').repeat(2).trim();
const AULA = { meta: { titulo: 'Aula com roteiro' }, cenas: [
  { titulo: 'Cena A', fala: 'Abertura da cena A.', passos: [
    { tipo: 'item', texto: 'um', fala: 'Fala do passo um.' },
    { tipo: 'item', texto: 'dois', fala: LONGA },
    { tipo: 'item', texto: 'três' } ] },
  { titulo: 'Cena B', passos: [{ tipo: 'item', texto: 'x', fala: 'Fala da cena B.' }] } ] };
const SEM_FALA = { meta: { titulo: 'Sem roteiro' }, cenas: [{ titulo: 'Cena', passos: [{ tipo: 'item', texto: 'um' }, { tipo: 'item', texto: 'dois' }] }, { titulo: 'Outra', passos: [] }] };

// Carrega a aula como o professor: painel Aula, Avançado, cola o JSON e aplica.
async function carregar(p, aula){
  await p.click('#bAula'); await p.click('#pAula [data-act="export"]');
  await p.fill('#taJson', JSON.stringify(aula)); await p.click('[data-act="jsonApply"]');
  await p.waitForTimeout(150);
}
const falas = p => p.$$eval('#roteiroTexto p', els => els.map(e => e.textContent));
const status = p => p.textContent('#status');
const avancar = async p => { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(60); };
const voltar = async p => { await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(60); };
// Quanto o texto já subiu, em pixels, lido da posição na tela.
const subiu = p => p.evaluate(() => { const c = s => document.querySelector(s).getBoundingClientRect().top; return Math.round((c('#roteiroJanela') + 8 - c('#roteiroTexto')) * 10) / 10; });
const altura = p => p.$eval('#roteiroJanela', e => e.offsetHeight);
const letra = p => p.$eval('#roteiroTexto', e => parseFloat(getComputedStyle(e).fontSize));
const rodando = async p => (await p.getAttribute('#bRotRodar', 'aria-label')).startsWith('Parar');
async function arrastar(p, seletor, dy){
  const b = await p.locator(seletor).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x, y + dy, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(80);
}
async function abrirRoteiro(opcoes = {}, aula = AULA){
  const app = await abrir(srv.url, { largura: 390, altura: 844, ...opcoes });
  await carregar(app.pagina, aula); await app.pagina.keyboard.press('o'); await app.pagina.waitForTimeout(150); return app;
}

test('as falas aparecem num texto corrido, com a marca onde entra o passo seguinte', async () => {
  const app = await abrir(srv.url, { largura: 1366, altura: 768 });
  try {
    const p = app.pagina;
    await carregar(p, AULA);
    assert.strictEqual(await p.isVisible('#roteiro'), false, 'desligado, a janela não aparece');
    await p.keyboard.press('o');
    assert.strictEqual(await p.isVisible('#roteiro'), true);
    assert.deepStrictEqual(await falas(p), ['Abertura da cena A.', 'Fala do passo um.', LONGA, 'Fala da cena B.']);
    assert.deepStrictEqual(await p.$$eval('#roteiroTexto p', els => els.map(e => e.classList.contains('toque'))), [false, true, true, true]);
    // os passos que a cena já mostra ao entrar não pedem toque, então a fala deles vem sem a marca
    await carregar(p, { meta: { titulo: 'Com início' }, cenas: [{ titulo: 'C', inicio: 2, fala: 'Abre.', passos: [{ tipo: 'item', texto: 'o {{sol}}', fala: 'Já à vista.' }, { tipo: 'item', texto: 'b', fala: 'Depois.' }] }] });
    assert.deepStrictEqual(await p.$$eval('#roteiroTexto p', els => els.map(e => e.classList.contains('toque'))), [false, false, true]);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('avançar e voltar mexem só no quadro, e o texto fica onde estava', async () => {
  const app = await abrirRoteiro();
  try {
    const p = app.pagina;
    await arrastar(p, '#roteiroJanela', -50); const y = await subiu(p); assert.ok(y > 40, `o texto deveria ter subido: ${y}`);
    await avancar(p); assert.match(await status(p), /1\/3/); await avancar(p); assert.match(await status(p), /2\/3/);
    await avancar(p); assert.match(await status(p), /3\/3/, 'a fala longa não segura o passo'); await avancar(p); assert.match(await status(p), /Cena 2\/2/);
    await voltar(p); assert.match(await status(p), /Cena 1\/2/);
    assert.strictEqual(await subiu(p), y, 'o texto não sai do lugar');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('um toque no texto roda e para, arrastar muda a posição e a velocidade muda o ritmo', async () => {
  const app = await abrirRoteiro();
  try {
    const p = app.pagina, percurso = async ms => { const a = await subiu(p), t = Date.now(); await p.waitForTimeout(ms); return (await subiu(p) - a) / (Date.now() - t) * 1000; };
    assert.strictEqual(await rodando(p), false); assert.ok(Math.abs(await percurso(400)) < 1, 'parado até o professor tocar');
    await p.click('#roteiroJanela'); assert.strictEqual(await rodando(p), true);
    const v5 = await percurso(1500); assert.ok(v5 > 5, `deveria subir: ${v5} px/s`);
    for (let i = 0; i < 5; i++) await p.click('[data-act="rotVel"][data-d="1"]');
    assert.strictEqual(await p.textContent('#rotVel'), '10');
    const v10 = await percurso(1500); assert.ok(v10 > v5 * 1.3, `mais rápido: ${v5} e ${v10} px/s`);
    await p.click('#roteiroJanela'); assert.strictEqual(await rodando(p), false); assert.ok(Math.abs(await percurso(300)) < 1, 'parou');
    const y = await subiu(p); await arrastar(p, '#roteiroJanela', 30); assert.ok(Math.abs(await subiu(p) - (y - 30)) < 2 || await subiu(p) === 0, 'arrastar para baixo volta o texto');
    assert.strictEqual(await rodando(p), false, 'arrastar não é toque');
    await p.click('#bRotRodar'); assert.strictEqual(await rodando(p), true); await arrastar(p, '#roteiroJanela', -40); assert.strictEqual(await rodando(p), true, 'depois de arrastar, continua subindo');
    await arrastar(p, '#roteiroJanela', -5000); await p.waitForTimeout(200);
    assert.strictEqual(await rodando(p), false, 'no fim, o texto para');
    const fim = await p.evaluate(() => { const c = s => document.querySelector(s).getBoundingClientRect(); return c('#roteiroTexto p:last-child').bottom - c('#roteiroJanela').top; });
    assert.ok(fim > 15, `a última linha continua à vista no fim: ${fim}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('letra, velocidade e altura mudam e são lembradas ao reabrir', async () => {
  const app = await abrirRoteiro();
  try {
    const p = app.pagina, l = await letra(p), h = await altura(p);
    await p.click('[data-act="rotLetra"][data-d="2"]'); await p.click('[data-act="rotLetra"][data-d="2"]'); await p.click('[data-act="rotVel"][data-d="-1"]'); await arrastar(p, '#roteiroAlca', 60);
    assert.strictEqual(await letra(p), l + 4); assert.ok(Math.abs(await altura(p) - (h + 60)) <= 1, `altura ${h} e ${await altura(p)}`);
    const h2 = await altura(p); await p.reload(); await p.waitForTimeout(500);
    assert.strictEqual(await letra(p), l + 4); assert.strictEqual(await altura(p), h2); assert.strictEqual(await p.textContent('#rotVel'), '4');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('mudar a letra mantém na guia a fala que estava sendo lida', async () => {
  const app = await abrirRoteiro();
  try {
    const p = app.pagina, naGuia = () => p.evaluate(() => { const y = document.querySelector('#roteiroJanela').getBoundingClientRect().top + 9; return [...document.querySelectorAll('#roteiroTexto p')].findIndex(e => { const r = e.getBoundingClientRect(); return r.top <= y && r.bottom + 16 > y; }); });
    const topo = await p.$eval('#roteiroTexto p:last-child', e => e.offsetTop); await arrastar(p, '#roteiroJanela', -topo - 4);
    assert.strictEqual(await naGuia(), 3);
    for (let i = 0; i < 4; i++) await p.click('[data-act="rotLetra"][data-d="2"]');
    assert.strictEqual(await naGuia(), 3, 'com a letra maior, a mesma fala continua na guia');
  } finally { await app.fechar(); }
});

test('gravar a partir de uma última fala curta não joga o texto para o início da aula', async () => {
  const app = await abrirRoteiro();
  try {
    const p = app.pagina; for (let i = 0; i < 4; i++) await avancar(p);
    await gravar(p, .5, async () => { assert.ok(await subiu(p) > 200, `o texto voltou para o início: ${await subiu(p)}`); });
    await p.click('#roteiroJanela'); assert.ok(await subiu(p) < 30, 'no fim, o toque recomeça do início');
  } finally { await app.fechar(); }
});

test('gravar leva o texto à fala da cena e o faz subir; pausar para; e mudar a janela não muda o vídeo', async () => {
  const app = await abrirRoteiro({}, { ...AULA, cenas: [AULA.cenas[0], { titulo: 'Cena B', fala: LONGA, passos: [] }] });
  try {
    const p = app.pagina, canvas = () => p.$eval('#cMain', c => [c.width, c.height]); await p.keyboard.press('a'); // 9:16: o quadro usa a altura toda
    for (let i = 0; i < 4; i++) await avancar(p); assert.match(await status(p), /Cena 2\/2/);
    const alvo = await p.$eval('#roteiroTexto p:last-child', e => e.offsetTop), antes = await canvas();
    const { bytes } = await gravar(p, .5, async () => {
      assert.ok(Math.abs(await subiu(p) - alvo) < 30, `o texto deveria partir da fala da cena 2 (${alvo}): ${await subiu(p)}`);
      await arrastar(p, '#roteiroJanela', 3000); assert.strictEqual(await rodando(p), true, 'gravando, o texto sobe');
      const palco = await p.$eval('#stage', e => e.offsetHeight); await arrastar(p, '#roteiroAlca', 80);
      assert.ok(await p.$eval('#stage', e => e.offsetHeight) < palco - 40, 'na tela, o quadro dá lugar à janela');
      const agora = await canvas(); assert.ok(agora.every((v, i) => Math.abs(v - antes[i]) <= 2), `os canvas da gravação não encolhem: ${antes} e ${agora}`);
      await p.keyboard.press('p'); assert.strictEqual(await rodando(p), false, 'pausar a gravação para o texto');
      await p.keyboard.press('p'); assert.strictEqual(await rodando(p), true, 'e continuar volta a subir');
    });
    assert.strictEqual(await rodando(p), false, 'terminou a gravação, o texto para');
    const r = await altoDoVideo(p, bytes, .3); assert.deepStrictEqual([r.w, r.h], [1080, 1920]);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

// Cor média de uma região do alto de um quadro do vídeo gravado.
async function altoDoVideo(p, bytes, quando = 1){
  return p.evaluate(async ([b64, quando]) => {
    const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
    await new Promise((ok, erro) => { v.onloadeddata = ok; v.onerror = () => erro(new Error('vídeo não abriu')); });
    v.currentTime = quando; await new Promise(ok => { v.onseeked = ok; });
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    const x = c.getContext('2d'); x.drawImage(v, 0, 0);
    const d = x.getImageData(0, 0, c.width, Math.round(c.height * .08)).data, m = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += d[i + k];
    return { w: c.width, h: c.height, media: m.map(s => Math.round(s / (d.length / 4))) };
  }, [Buffer.from(bytes).toString('base64'), quando]);
}

test('a faixa do roteiro não entra no vídeo, em 16:9, em 9:16 e com a câmera em tela cheia', async () => {
  const app = await abrir(srv.url, { largura: 1366, altura: 768 });
  try {
    const p = app.pagina;
    await carregar(p, AULA); await p.keyboard.press('o'); await avancar(p);
    for (const [nome, preparar, tamanho] of [['16:9', async () => {}, [1920, 1080]], ['9:16', () => p.keyboard.press('a'), [1080, 1920]],
      ['câmera em tela cheia', async () => { await p.keyboard.press('w'); await p.waitForTimeout(1500); await p.keyboard.press('d'); await p.waitForTimeout(800); }, [1080, 1920]]]){
      await preparar();
      assert.strictEqual(await p.isVisible('#roteiro'), true, `${nome}: a faixa deveria estar na tela`);
      const { bytes } = await gravar(p, 1.5);
      const r = await altoDoVideo(p, bytes);
      assert.deepStrictEqual([r.w, r.h], tamanho, `${nome}: tamanho do vídeo`);
      // a faixa é quase preta; no alto do vídeo fica a moldura do quadro ou a câmera, nunca o preto da faixa
      assert.ok(r.media.reduce((a, b) => a + b) > 90, `${nome}: o alto do vídeo não deveria ser a faixa escura do roteiro: ${JSON.stringify(r.media)}`);
    }
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

for (const [w, h] of [[1366, 768], [390, 844], [844, 390]]){
  test(`em ${w}x${h}, a faixa fica no alto da tela, legível, sem cobrir o quadro nem a base`, async () => {
    const app = await abrir(srv.url, { largura: Math.min(w, 1366), altura: Math.max(h, 768) }); // o painel da aula não cabe no celular deitado
    try {
      const p = app.pagina;
      await carregar(p, AULA); await p.setViewportSize({ width: w, height: h }); await p.keyboard.press('o'); await p.waitForTimeout(200);
      const r = await p.evaluate(() => {
        const caixa = s => document.querySelector(s).getBoundingClientRect(), f = caixa('#roteiro');
        const cruza = b => f.left < b.right - 1 && b.left < f.right - 1 && f.top < b.bottom - 1 && b.top < f.bottom - 1;
        return { topo: f.top, fonte: parseFloat(getComputedStyle(document.querySelector('#roteiroTexto')).fontSize), quadro: cruza(caixa('#stage')), sobra: caixa('#wrap').height / innerHeight, base: cruza(caixa('#bar')) };
      });
      assert.strictEqual(r.topo, 0, 'a faixa fica na primeira linha da tela, junto da lente');
      assert.ok(r.fonte >= 18, `letra de ${r.fonte}px`);
      assert.strictEqual(r.quadro, false, 'a faixa não cobre o quadro');
      assert.ok(r.sobra > .3, `o quadro deveria ficar com lugar na tela: ${r.sobra}`);
      assert.strictEqual(r.base, false, 'a faixa não cobre a base');
      assert.deepStrictEqual(app.erros, []);
    } finally { await app.fechar(); }
  });
}

test('numa aula sem fala nada muda, mesmo com o roteiro ligado', async () => {
  const app = await abrir(srv.url, { largura: 1366, altura: 768, antes: "try { localStorage.setItem('quadro-aulas:roteiro', '1'); } catch (_){}" });
  try {
    const p = app.pagina;
    await carregar(p, SEM_FALA);
    assert.strictEqual(await p.isVisible('#roteiro'), false, 'sem fala, a faixa não aparece');
    assert.strictEqual(await p.isVisible('#bRoteiro'), false, 'sem fala, o botão não aparece');
    await avancar(p); await avancar(p);
    assert.match(await status(p), /Cena 1\/2 · passo 2\/2/);
    await avancar(p);
    assert.match(await status(p), /Cena 2\/2/, 'o avanço é o de sempre: dois toques revelam os dois passos e o terceiro muda de cena');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('o roteiro ligado é lembrado ao reabrir e continua na tela limpa', async () => {
  const app = await abrir(srv.url, { largura: 1366, altura: 768 });
  try {
    const p = app.pagina;
    await carregar(p, AULA); await p.click('#bRoteiro');
    assert.strictEqual(await p.getAttribute('#bRoteiro', 'aria-pressed'), 'true');
    await p.reload(); await p.waitForTimeout(500);
    assert.strictEqual(await p.isVisible('#roteiro'), true, 'ao reabrir, o roteiro continua ligado');
    assert.strictEqual((await falas(p))[0], 'Abertura da cena A.');
    await p.keyboard.press('h');
    assert.strictEqual(await p.isVisible('#bar'), false);
    assert.strictEqual(await p.isVisible('#roteiro'), true, 'na tela limpa, a faixa continua');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
