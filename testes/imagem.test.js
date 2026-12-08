// Critérios do #74: a aula pode vir num .zip, com o aula.json e a pasta imagens/, e o passo imagem
// mostra a figura no quadro, na gravação, depois de recarregar e na mesa (o teste da mesa está em
// mesa.test.js). O .json solto continua como antes, e o zip com problema dá aviso sem trocar a aula.
// A imagem de teste é magenta, cor que nenhum tema usa, para ser achada no canvas do quadro.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir, gravar, pngSolido, fazerZip, abrirArquivo, pixelsMagenta } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const MAGENTA = [255, 0, 255];
const aula = (passoImagem = { tipo: 'imagem', arquivo: 'imagens/figura.png', alt: 'Um quadrado magenta' }) => ({
  meta: { titulo: 'Aula com imagem', formato: '16:9', tema: 'quadro-negro' },
  cenas: [{ id: 'figura', titulo: 'Olhe a figura', layout: 'lista', passos: [{ tipo: 'item', texto: 'Antes da figura.', cor: 'branco' }, passoImagem] }]
});
// PNG que declara medidas enormes no cabeçalho, com dados de mentira: decodificado de verdade, ocuparia gigabytes.
const zlib = require('node:zlib');
const pngComMedidas = (w, h) => { const png = pngSolido(1, 1, MAGENTA); png.writeUInt32BE(w, 16); png.writeUInt32BE(h, 20);
  png.writeUInt32BE(zlib.crc32(png.subarray(12, 29)) >>> 0, 29); return png; };
const zipBom = () => fazerZip({ 'aula.json': JSON.stringify(aula()), 'imagens/figura.png': pngSolido(160, 90, MAGENTA) });
const avancar = async (p, n) => { for (let i = 0; i < n; i++){ await p.keyboard.press('ArrowRight'); await p.waitForTimeout(700); } await p.waitForTimeout(900); };
const nomeAula = p => p.locator('#nomeAula').textContent();
const aviso = p => p.locator('#toast').textContent();

test('a imagem do .zip aparece no passo dela, nos dois formatos e nos quatro temas', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await abrirArquivo(p, 'aula.zip', zipBom());
    await p.waitForFunction(() => document.querySelector('#nomeAula').textContent === 'Aula com imagem');
    await avancar(p, 1);
    assert.strictEqual(await pixelsMagenta(p), 0, 'a imagem apareceu antes do passo dela');
    await avancar(p, 1);
    const n16 = await pixelsMagenta(p);
    assert.ok(n16 > 5000, `a imagem não apareceu no 16:9 (${n16} pixels)`);
    for (let t = 0; t < 3; t++){
      await p.keyboard.press('t'); await p.waitForTimeout(700);
      assert.ok(await pixelsMagenta(p) > 5000, `a imagem sumiu no tema ${t + 2}`);
    }
    await p.keyboard.press('t'); await p.click('[data-act="formato"][data-f="9:16"]'); await p.waitForTimeout(1200);
    await avancar(p, 2);
    assert.ok(await pixelsMagenta(p) > 5000, 'a imagem não apareceu no 9:16');
    await p.keyboard.press('d'); await p.waitForTimeout(1500); // câmera em tela cheia e o quadro no cartão
    assert.strictEqual(await p.evaluate(() => document.body.classList.contains('cartao')), true, 'o modo cartão não ligou');
    assert.ok(await pixelsMagenta(p) > 2000, 'a imagem não apareceu no modo cartão');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('a imagem entra na gravação', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await abrirArquivo(p, 'aula.zip', zipBom());
    await p.waitForFunction(() => document.querySelector('#nomeAula').textContent === 'Aula com imagem');
    const { bytes } = await gravar(p, 4, async () => { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500); await p.keyboard.press('ArrowRight'); });
    const n = await p.evaluate(async b64 => {
      const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
      await new Promise((ok, erro) => { v.onloadeddata = ok; v.onerror = () => erro(new Error('vídeo não abriu')); });
      v.currentTime = 3.2; await new Promise(ok => { v.onseeked = ok; });
      const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const x = c.getContext('2d'); x.drawImage(v, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; let k = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] > 190 && d[i + 1] < 90 && d[i + 2] > 190) k++; return k;
    }, Buffer.from(bytes).toString('base64'));
    assert.ok(n > 5000, `a imagem não está no vídeo (${n} pixels)`);
  } finally { await app.fechar(); }
});

test('o .json solto continua funcionando, e o que pede imagem mostra a moldura e avisa', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    const semImagem = { meta: { titulo: 'Só texto' }, cenas: [{ titulo: 'Cena', passos: [{ tipo: 'item', texto: 'Um item.' }] }] };
    await abrirArquivo(p, 'aula.json', Buffer.from(JSON.stringify(semImagem)));
    await p.waitForFunction(() => document.querySelector('#nomeAula').textContent === 'Só texto');
    assert.match(await aviso(p), /Aula carregada: Só texto/);
    await abrirArquivo(p, 'aula.json', Buffer.from(JSON.stringify(aula())));
    await p.waitForFunction(() => document.querySelector('#nomeAula').textContent === 'Aula com imagem');
    assert.match(await aviso(p), /pede imagens/);
    // a moldura: um retângulo tracejado com o texto alternativo, no lugar da figura. Conta a tinta clara
    // da metade de baixo do quadro, onde antes do passo da imagem não há nada.
    const claros = () => p.evaluate(() => { const c = document.querySelector('#cMain'), d = c.getContext('2d').getImageData(0, c.height / 2 | 0, c.width, c.height / 2 | 0).data; let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] > 180 && d[i + 1] > 180 && d[i + 2] > 160) n++; return n; });
    await avancar(p, 1); const antes = await claros();
    await avancar(p, 1); const depois = await claros();
    assert.strictEqual(await pixelsMagenta(p), 0);
    assert.ok(antes < 50 && depois > 600, `a moldura não apareceu (${antes} -> ${depois})`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('a figura de uma aula não aparece na aula seguinte, nem depois de recarregar', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await abrirArquivo(p, 'aula.zip', zipBom());
    await p.waitForFunction(() => document.querySelector('#nomeAula').textContent === 'Aula com imagem');
    // a aula modelo entra por outro caminho que não o arquivo; depois, uma aula colada que pede o mesmo nome de figura
    await p.evaluate(() => document.querySelector('[data-act="modelo"]').click()); await p.waitForTimeout(500);
    const outra = { ...aula(), meta: { titulo: 'Outra aula', formato: '16:9', tema: 'quadro-negro' } };
    await p.evaluate(t => { document.querySelector('#taJson').value = t; document.querySelector('[data-act="jsonApply"]').click(); }, JSON.stringify(outra));
    await p.waitForFunction(() => document.querySelector('#nomeAula').textContent === 'Outra aula');
    await avancar(p, 2);
    assert.strictEqual(await pixelsMagenta(p), 0, 'a figura da aula anterior apareceu na aula nova');
    await p.waitForTimeout(500); await p.reload();
    await p.waitForFunction(() => document.querySelector('#nomeAula').textContent === 'Outra aula');
    await avancar(p, 2);
    assert.strictEqual(await pixelsMagenta(p), 0, 'a figura da aula anterior voltou depois de recarregar');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('editar o JSON da aula, até o título, mantém as figuras; outra aula sem título não herda', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    const semTitulo = { ...aula(), meta: { formato: '16:9', tema: 'quadro-negro' } };
    await abrirArquivo(p, 'aula.zip', fazerZip({ 'aula.json': JSON.stringify(semTitulo), 'imagens/figura.png': pngSolido(160, 90, MAGENTA) }));
    await p.waitForFunction(() => document.querySelector('#toast').textContent.startsWith('Aula carregada'));
    // o professor abre o editor de JSON da aula e muda o título
    await p.evaluate(() => { document.querySelector('[data-act="export"]').click(); const ta = document.querySelector('#taJson'), j = JSON.parse(ta.value);
      j.meta.titulo = 'Título novo'; ta.value = JSON.stringify(j); document.querySelector('[data-act="jsonApply"]').click(); });
    await p.waitForFunction(() => document.querySelector('#nomeAula').textContent === 'Título novo');
    await avancar(p, 2);
    assert.ok(await pixelsMagenta(p) > 5000, 'a figura sumiu ao mudar o título');
    await p.waitForTimeout(500); await p.reload();
    await p.waitForFunction(() => document.querySelector('#nomeAula').textContent === 'Título novo');
    await avancar(p, 2);
    assert.ok(await pixelsMagenta(p) > 5000, 'a figura sumiu ao recarregar depois de mudar o título');
    // agora uma aula colada, sem título, que pede o mesmo nome de figura: mostra a moldura
    await p.evaluate(t => { document.querySelector('[data-act="export"]').click(); document.querySelector('#taJson').value = t; document.querySelector('[data-act="jsonApply"]').click(); }, JSON.stringify(semTitulo));
    await p.waitForTimeout(600); await avancar(p, 2);
    assert.strictEqual(await pixelsMagenta(p), 0, 'a aula colada sem título herdou a figura');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('num navegador sem DecompressionStream, o .zip dá aviso em português', async () => {
  const app = await abrir(srv.url, { antes: () => { delete window.DecompressionStream; } });
  try {
    const p = app.pagina;
    await abrirArquivo(p, 'aula.zip', zipBom());
    await p.waitForFunction(() => /Não foi possível carregar/.test(document.querySelector('#toast').textContent), null, { timeout: 10000 });
    assert.match(await aviso(p), /navegador não abre \.zip/);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('com o Roteiro ligado, o passo imagem mostra o texto alternativo na faixa', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await abrirArquivo(p, 'aula.zip', zipBom());
    await p.waitForFunction(() => document.querySelector('#nomeAula').textContent === 'Aula com imagem');
    await p.click('#bRoteiro'); await avancar(p, 2);
    assert.match(await p.locator('#roteiroTexto').textContent(), /Um quadrado magenta/);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('depois de recarregar a página, a aula volta com a imagem', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await abrirArquivo(p, 'aula.zip', zipBom());
    await p.waitForFunction(() => document.querySelector('#nomeAula').textContent === 'Aula com imagem');
    await p.waitForTimeout(800); // o IndexedDB grava depois da carga
    await p.reload();
    await p.waitForFunction(() => document.querySelector('#nomeAula').textContent === 'Aula com imagem');
    await avancar(p, 2);
    assert.ok(await pixelsMagenta(p) > 5000, 'a imagem não voltou depois de recarregar');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('o .zip com problema dá aviso e a aula anterior continua no quadro', async () => {
  const app = await abrir(srv.url);
  const png = pngSolido(16, 16, MAGENTA), svg = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>';
  const comImagem = arquivo => JSON.stringify(aula({ tipo: 'imagem', arquivo, alt: 'x' }));
  const casos = {
    'sem aula.json': [fazerZip({ 'imagens/figura.png': png }), /aula\.json/],
    'JSON inválido': [fazerZip({ 'aula.json': '{ "meta": ', 'imagens/figura.png': png }), /não é um JSON válido/],
    'imagem que não está no zip': [fazerZip({ 'aula.json': comImagem('imagens/outra.png') }), /não está no \.zip/],
    'SVG com o nome de PNG': [fazerZip({ 'aula.json': comImagem('imagens/figura.png'), 'imagens/figura.png': svg }), /não é uma imagem PNG, JPEG ou WebP/],
    'SVG': [fazerZip({ 'aula.json': comImagem('imagens/figura.svg'), 'imagens/figura.svg': svg }), /\.png, \.jpg ou \.webp/],
    'caminho com ../': [fazerZip({ 'aula.json': comImagem('imagens/../figura.png'), 'figura.png': png }), /pasta imagens\//],
    'imagem acima do limite': [fazerZip({ 'aula.json': comImagem('imagens/figura.png'), 'imagens/figura.png': Buffer.alloc(12 * 1048576) }), /limite/],
    'tamanho declarado falso': [fazerZip({ 'aula.json': comImagem('imagens/figura.png'), 'imagens/figura.png': Buffer.alloc(12 * 1048576) }, { tamanhoFalso: 1000 }), /limite de 10 MB ao descompactar/],
    'arquivo que não é zip': [Buffer.from('isto não é um zip'), /não é um \.zip válido/],
    'imagem de medidas enormes': [fazerZip({ 'aula.json': comImagem('imagens/figura.png'), 'imagens/figura.png': pngComMedidas(20000, 20000) }), /20000 x 20000 pixels/],
    'índice corrompido': [fazerZip({ 'aula.json': comImagem('imagens/figura.png'), 'imagens/figura.png': png }, { localFora: true }), /\.zip está corrompido/],
    'zip acima de 50 MB': [Buffer.alloc(51 * 1048576), /o limite é 50 MB/]
  };
  try {
    const p = app.pagina;
    await abrirArquivo(p, 'aula.zip', zipBom());
    await p.waitForFunction(() => document.querySelector('#nomeAula').textContent === 'Aula com imagem');
    for (const [caso, [buf, msg]] of Object.entries(casos)){
      await p.evaluate(() => { document.querySelector('#toast').textContent = ''; });
      await abrirArquivo(p, 'ruim.zip', buf);
      await p.waitForFunction(() => /Não foi possível carregar/.test(document.querySelector('#toast').textContent), null, { timeout: 10000 }).catch(() => {});
      const t = await aviso(p);
      assert.match(t, /Não foi possível carregar/, `${caso}: sem aviso`);
      assert.match(t, msg, `${caso}: aviso "${t}"`);
      assert.strictEqual(await nomeAula(p), 'Aula com imagem', `${caso}: a aula anterior saiu`);
    }
    await avancar(p, 2);
    assert.ok(await pixelsMagenta(p) > 50, 'a imagem da aula anterior sumiu');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
