// Critérios do #24: depois de gravar, o professor manda o vídeo direto para o Instagram, o TikTok
// ou o WhatsApp pela folha de compartilhamento do sistema, sem ir à galeria. O Chromium dos testes
// não tem navigator.share, então cada teste simula o aparelho antes de o app carregar.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir, gravar, caixasMp4, duracaoMvhd } = require('./apoio');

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

test('depois de gravar, o botão compartilha o MP4 remontado, com o nome do vídeo salvo', async () => {
  const app = await abrir(srv.url, { antes: comCompartilhar('ok') });
  try {
    const { nome } = await gravar(app.pagina, 3);
    await app.pagina.waitForSelector('#bCompartilhar:not([hidden])', { timeout: 10000 });
    await app.pagina.click('#bCompartilhar');
    await app.pagina.waitForFunction(() => window.__share.chamadas.length > 0, null, { timeout: 10000 });
    const [c] = await app.pagina.evaluate(() => window.__share.chamadas);
    assert.strictEqual(c.n, 1);
    assert.strictEqual(c.nome, nome);
    assert.strictEqual(c.tipo, 'video/mp4');
    const bytes = Buffer.from(c.b64, 'base64');
    const tipos = caixasMp4(bytes).map(x => x.t);
    assert.ok(!tipos.includes('moof'), `o arquivo compartilhado não pode ser fragmentado; caixas: ${tipos.join(' ')}`);
    const dur = duracaoMvhd(bytes);
    assert.ok(dur >= 2.5 && dur <= 4.5, `duração no mvhd do arquivo compartilhado: ${dur} s`);
    await app.pagina.waitForSelector('#bCompartilhar[hidden]', { state: 'attached', timeout: 5000 });
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('sem compartilhamento de arquivos, o botão não aparece e o vídeo é baixado como antes', async () => {
  const app = await abrir(srv.url, { antes: semCompartilhar });
  try {
    const { nome } = await gravar(app.pagina, 2);
    assert.match(nome, /\.mp4$/);
    await app.pagina.waitForTimeout(800);
    assert.strictEqual(await visivel(app.pagina, '#bCompartilhar'), false);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('cancelar a folha de compartilhamento não mostra erro e o botão continua para tentar de novo', async () => {
  const app = await abrir(srv.url, { antes: comCompartilhar('cancela') });
  try {
    await gravar(app.pagina, 2); // o download já aconteceu aqui: o vídeo está salvo
    await app.pagina.waitForSelector('#bCompartilhar:not([hidden])', { timeout: 10000 });
    await app.pagina.click('#bCompartilhar');
    await app.pagina.waitForFunction(() => window.__share.chamadas.length > 0, null, { timeout: 10000 });
    await app.pagina.waitForTimeout(300);
    assert.strictEqual(await app.pagina.evaluate(() => document.querySelector('#toast').classList.contains('erro')), false, 'não pode aparecer aviso de erro');
    assert.strictEqual(await visivel(app.pagina, '#bCompartilhar'), true);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('o botão fica fora do vídeo: escondido durante a gravação e fora do palco', async () => {
  const app = await abrir(srv.url, { antes: comCompartilhar('ok') });
  try {
    await gravar(app.pagina, 2);
    await app.pagina.waitForSelector('#bCompartilhar:not([hidden])', { timeout: 10000 });
    assert.strictEqual(await app.pagina.evaluate(() => !!document.querySelector('#stage #bCompartilhar')), false);
    // uma nova gravação esconde o botão do vídeo anterior
    await app.pagina.keyboard.press('g');
    await app.pagina.waitForFunction(() => document.body.classList.contains('gravando'), null, { timeout: 15000 });
    assert.strictEqual(await visivel(app.pagina, '#bCompartilhar'), false);
    const baixou = app.pagina.waitForEvent('download', { timeout: 30000 });
    await app.pagina.waitForTimeout(1000);
    await app.pagina.keyboard.press('g');
    await baixou;
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
