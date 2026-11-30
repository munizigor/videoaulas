// Critérios do #35: com o roteiro ligado, a fala do passo atual aparece numa faixa no alto da tela,
// junto da lente; fala longa vem em trechos; e a faixa nunca entra no vídeo gravado.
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
const fala = p => p.textContent('#roteiroTexto');
const pos = p => p.textContent('#roteiroPos');
const status = p => p.textContent('#status');
const avancar = async p => { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(60); };
const voltar = async p => { await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(60); };

test('a faixa mostra a fala de abertura e a de cada passo, ao avançar e ao voltar', async () => {
  const app = await abrir(srv.url, { largura: 1366, altura: 768 });
  try {
    const p = app.pagina;
    await carregar(p, AULA);
    assert.strictEqual(await p.isVisible('#roteiro'), false, 'desligado, a faixa não aparece');
    await p.keyboard.press('o');
    assert.strictEqual(await p.isVisible('#roteiro'), true);
    assert.strictEqual(await fala(p), 'Abertura da cena A.');
    await avancar(p); assert.strictEqual(await fala(p), 'Fala do passo um.');
    await voltar(p); assert.strictEqual(await fala(p), 'Abertura da cena A.');
    await avancar(p); assert.strictEqual(await fala(p), 'Fala do passo um.');
    assert.match(await status(p), /passo 1\/3/);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

for (const [w, h] of [[1366, 768], [390, 844]]){
  test(`em ${w}x${h}, a fala longa vem em trechos que cabem na faixa e o passo só avança depois do último`, async () => {
    const app = await abrir(srv.url, { largura: w, altura: h });
    try {
      const p = app.pagina;
      await carregar(p, AULA); await p.keyboard.press('o');
      await avancar(p); await avancar(p);
      const [, total] = (await pos(p)).split('/').map(Number);
      assert.ok(total > 1, `a fala longa deveria ter mais de um trecho: "${await pos(p)}"`);
      const lidos = [];
      for (let i = 1; i <= total; i++){
        assert.strictEqual(await pos(p), `${i}/${total}`);
        assert.match(await status(p), /2\/3/, 'enquanto há trechos, o passo não avança');
        const cabe = await p.$eval('#roteiroTexto', el => el.scrollHeight <= el.clientHeight + 1);
        assert.ok(cabe, `o trecho ${i} deveria caber na faixa`);
        lidos.push(await fala(p));
        if (i < total) await avancar(p);
      }
      assert.strictEqual(lidos.join(' '), LONGA.replace(/\s+/g, ' '), 'os trechos juntos formam a fala inteira');
      await voltar(p); assert.strictEqual(await pos(p), `${total - 1}/${total}`, 'voltar volta um trecho');
      await avancar(p); await avancar(p);
      assert.match(await status(p), /3\/3/, 'depois do último trecho, o passo seguinte aparece');
      assert.strictEqual(await fala(p), '', 'o passo sem fala deixa a faixa vazia');
      assert.deepStrictEqual(app.erros, []);
    } finally { await app.fechar(); }
  });
}

// Cor média de uma região do alto de um quadro do vídeo gravado.
async function altoDoVideo(p, bytes){
  return p.evaluate(async b64 => {
    const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
    await new Promise((ok, erro) => { v.onloadeddata = ok; v.onerror = () => erro(new Error('vídeo não abriu')); });
    v.currentTime = 1; await new Promise(ok => { v.onseeked = ok; });
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    const x = c.getContext('2d'); x.drawImage(v, 0, 0);
    const d = x.getImageData(0, 0, c.width, Math.round(c.height * .08)).data, m = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += d[i + k];
    return { w: c.width, h: c.height, media: m.map(s => Math.round(s / (d.length / 4))) };
  }, Buffer.from(bytes).toString('base64'));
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

for (const [w, h] of [[1366, 768], [390, 844]]){
  test(`em ${w}x${h}, a faixa fica no alto da tela, legível, sem cobrir o quadro nem a base`, async () => {
    const app = await abrir(srv.url, { largura: w, altura: h });
    try {
      const p = app.pagina;
      await carregar(p, AULA); await p.keyboard.press('o');
      const r = await p.evaluate(() => {
        const caixa = s => document.querySelector(s).getBoundingClientRect(), f = caixa('#roteiro');
        const cruza = b => f.left < b.right - 1 && b.left < f.right - 1 && f.top < b.bottom - 1 && b.top < f.bottom - 1;
        return { topo: f.top, fonte: parseFloat(getComputedStyle(document.querySelector('#roteiroTexto')).fontSize), quadro: cruza(caixa('#stage')), base: cruza(caixa('#bar')) };
      });
      assert.strictEqual(r.topo, 0, 'a faixa fica na primeira linha da tela, junto da lente');
      assert.ok(r.fonte >= 18, `letra de ${r.fonte}px`);
      assert.strictEqual(r.quadro, false, 'a faixa não cobre o quadro');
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
    assert.strictEqual(await fala(p), 'Abertura da cena A.');
    await p.keyboard.press('h');
    assert.strictEqual(await p.isVisible('#bar'), false);
    assert.strictEqual(await p.isVisible('#roteiro'), true, 'na tela limpa, a faixa continua');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
