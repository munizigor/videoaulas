// Critérios do #24: depois de gravar, o professor manda o vídeo direto para o Instagram, o TikTok
// ou o WhatsApp pela folha de compartilhamento do sistema, sem ir à galeria. Desde o #69 o botão
// mora na prévia do vídeo, e compartilhar não exige salvar antes. O Chromium dos testes
// não tem navigator.share, então cada teste simula o aparelho antes de o app carregar.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir, gravar, caixasMp4, duracaoMvhd } = require('./apoio');

// Grava pelo teclado e para, deixando a prévia aberta sem salvar.
async function gravarAtePrevia(p, segundos){
  await p.keyboard.press('g');
  await p.waitForFunction(() => document.body.classList.contains('gravando'), null, { timeout: 15000 });
  await p.waitForTimeout(segundos * 1000);
  await p.keyboard.press('g');
  await p.waitForSelector('#mPrev.on', { timeout: 30000 });
}

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

// Aparelho com compartilhamento de arquivos. Guarda o que o app pediu para compartilhar,
// com os bytes do arquivo em base64, para o teste conferir o MP4. Com modo 'cancela', a folha
// é fechada sem escolher destino, como o navegador faz (AbortError).
const comCompartilhar = modo => `(() => {
  window.__share = { chamadas: [] };
  Object.defineProperty(Navigator.prototype, 'canShare', { configurable: true, value: d => !!(d && d.files && d.files.length) });
  Object.defineProperty(Navigator.prototype, 'share', { configurable: true, value: async d => {
    const fs = d.files || [], f = fs[0];
    const b = new Uint8Array(await f.arrayBuffer()); let s = '';
    for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768));
    window.__share.chamadas.push({ n: fs.length, nome: f.name, tipo: f.type, b64: btoa(s) });
    if (${JSON.stringify(modo)} === 'cancela') throw new DOMException('Share canceled', 'AbortError');
  } });
})();`;
const semCompartilhar = '(() => { delete Navigator.prototype.share; delete Navigator.prototype.canShare; })();';

const visivel = (pagina, sel) => pagina.evaluate(s => { const e = document.querySelector(s); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; }, sel);

test('na prévia, o botão compartilha o MP4 remontado sem precisar salvar antes', async () => {
  const app = await abrir(srv.url, { antes: comCompartilhar('ok') });
  try {
    const p = app.pagina;
    await gravarAtePrevia(p, 3);
    await p.waitForSelector('#bCompartilhar:not([hidden])', { timeout: 10000 });
    await p.click('#bCompartilhar');
    await p.waitForFunction(() => window.__share.chamadas.length > 0, null, { timeout: 10000 });
    const [c] = await p.evaluate(() => window.__share.chamadas);
    assert.strictEqual(c.n, 1);
    assert.match(c.nome, /\.mp4$/);
    assert.strictEqual(c.tipo, 'video/mp4');
    const bytes = Buffer.from(c.b64, 'base64');
    const tipos = caixasMp4(bytes).map(x => x.t);
    assert.ok(!tipos.includes('moof'), `o arquivo compartilhado não pode ser fragmentado; caixas: ${tipos.join(' ')}`);
    const dur = duracaoMvhd(bytes);
    assert.ok(dur >= 2.5 && dur <= 4.5, `duração no mvhd do arquivo compartilhado: ${dur} s`);
    await p.waitForFunction(() => /compartilhado/i.test(document.querySelector('#prevInfo').textContent), null, { timeout: 5000 });
    assert.strictEqual(await visivel(p, '#bCompartilhar'), true, 'o botão continua, para mandar a outro lugar');
    assert.strictEqual((await p.textContent('#bPrevFechar')).trim(), 'Fechar', 'compartilhado, a prévia fecha sem pedir confirmação');
    await p.click('#bPrevFechar');
    assert.strictEqual(await visivel(p, '#mPrev'), false);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('sem compartilhamento de arquivos, o botão não aparece e o vídeo é salvo pelo botão Salvar', async () => {
  const app = await abrir(srv.url, { antes: semCompartilhar });
  try {
    await gravarAtePrevia(app.pagina, 2);
    assert.strictEqual(await visivel(app.pagina, '#bCompartilhar'), false);
    assert.strictEqual(await visivel(app.pagina, '#bPrevSalvar'), true);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
  const outro = await abrir(srv.url, { antes: semCompartilhar });
  try {
    const { nome } = await gravar(outro.pagina, 2);
    assert.match(nome, /\.mp4$/);
    assert.deepStrictEqual(outro.erros, []);
  } finally { await outro.fechar(); }
});

test('cancelar a folha de compartilhamento não mostra erro, o botão continua e o vídeo segue sem salvar', async () => {
  const app = await abrir(srv.url, { antes: comCompartilhar('cancela') });
  try {
    const p = app.pagina;
    await gravarAtePrevia(p, 2);
    await p.waitForSelector('#bCompartilhar:not([hidden])', { timeout: 10000 });
    await p.click('#bCompartilhar');
    await p.waitForFunction(() => window.__share.chamadas.length > 0, null, { timeout: 10000 });
    await p.waitForTimeout(300);
    assert.strictEqual(await p.evaluate(() => document.querySelector('#toast').classList.contains('erro')), false, 'não pode aparecer aviso de erro');
    assert.strictEqual(await visivel(p, '#bCompartilhar'), true);
    assert.match(await p.textContent('#prevInfo'), /ainda não foi salvo/);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('o botão fica fora do vídeo: mora na prévia, fora do palco, e some quando a prévia fecha', async () => {
  const app = await abrir(srv.url, { antes: comCompartilhar('ok') });
  try {
    const p = app.pagina;
    await gravar(p, 2, { manterPrevia: true });
    await p.waitForSelector('#bCompartilhar:not([hidden])', { timeout: 10000 });
    assert.strictEqual(await p.evaluate(() => !!document.querySelector('#stage #bCompartilhar, #stage #mPrev')), false);
    await p.click('#bPrevFechar');
    assert.strictEqual(await visivel(p, '#bCompartilhar'), false);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
