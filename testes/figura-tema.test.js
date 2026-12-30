// Critérios do #94: a figura de fundo transparente, com as cores do giz, troca para as cores do tema nos
// temas claros, na tela e na gravação; nos escuros, e com outras cores ou fundo cheio, fica como veio.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir, gravar, fazerZip, abrirArquivo } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const GIZ = '#a3e68f', TINTA = { 'quadro-branco': '#15803d', 'folha-de-prova': '#166534' };
// Abre uma aula com uma figura de 400x200: um retângulo da cor dada no meio, sobre o fundo dado (ou nenhum).
async function abrirFigura(p, tema, cor, fundo = null){
  const b64 = await p.evaluate(([cor, fundo]) => { const c = document.createElement('canvas'); c.width = 400; c.height = 200; const x = c.getContext('2d');
    if (fundo){ x.fillStyle = fundo; x.fillRect(0, 0, 400, 200); } x.fillStyle = cor; x.fillRect(100, 40, 200, 120); return c.toDataURL('image/png').split(',')[1]; }, [cor, fundo]);
  const aula = { meta: { titulo: 'Figura ' + tema + cor + fundo, formato: '16:9', tema }, cenas: [{ titulo: '', layout: 'lista', passos: [{ tipo: 'imagem', arquivo: 'imagens/f.png', alt: 'figura' }] }] };
  await abrirArquivo(p, 'aula.zip', fazerZip({ 'aula.json': JSON.stringify(aula), 'imagens/f.png': Buffer.from(b64, 'base64') }));
  await p.waitForFunction(t => document.querySelector('#nomeAula').textContent === t, aula.meta.titulo);
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1300);
}
// Quantos pixels do quadro têm a cor (com folga pequena).
const conta = (p, cor) => p.evaluate(cor => { const c = document.querySelector('#cMain'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, q = [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16));
  let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && q.every((v, k) => Math.abs(v - d[i + k]) < 6)) n++; return n; }, cor);

test('a figura de giz ganha a cor do tema claro, e volta ao trocar para o escuro', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await abrirFigura(p, 'quadro-negro', GIZ);
    assert.ok(await conta(p, GIZ) > 3000, 'no quadro-negro a figura fica como veio');
    for (const tema of ['quadro-branco', 'folha-de-prova', 'placa-de-alerta', 'quadro-negro']){
      await p.keyboard.press('t'); await p.waitForTimeout(700);
      const giz = await conta(p, GIZ), tinta = await conta(p, TINTA[tema] || '#15803d');
      if (TINTA[tema]) assert.ok(tinta > 3000 && giz === 0, `${tema}: giz ${giz}, tinta ${tinta}`);
      else assert.ok(giz > 3000 && tinta === 0, `${tema}: giz ${giz}, tinta ${tinta}`);
    }
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('na placa de alerta, que é escura, o branco do giz fica igual', async () => {
  const app = await abrir(srv.url);
  try {
    await abrirFigura(app.pagina, 'placa-de-alerta', '#f3efe4');
    assert.ok(await conta(app.pagina, '#f3efe4') > 3000);
  } finally { await app.fechar(); }
});

test('figura com outra cor ou com fundo cheio não muda no tema claro', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await abrirFigura(p, 'quadro-branco', '#ff00ff'); assert.ok(await conta(p, '#ff00ff') > 3000, 'a cor de fora do giz deveria ficar');
    await abrirFigura(p, 'quadro-branco', GIZ, '#f3efe4'); assert.ok(await conta(p, GIZ) > 3000, 'com o fundo cheio, a figura deveria ficar como veio');
  } finally { await app.fechar(); }
});

test('a cor do tema sai no vídeo gravado', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina; await abrirFigura(p, 'quadro-branco', GIZ);
    const { bytes } = await gravar(p, 1.5, async () => { await p.keyboard.press('ArrowRight'); });
    const n = await p.evaluate(async b64 => {
      const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
      await new Promise((ok, erro) => { v.onloadeddata = ok; v.onerror = () => erro(new Error('vídeo não abriu')); }); v.currentTime = v.duration - .2; await new Promise(ok => { v.onseeked = ok; });
      const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const x = c.getContext('2d'); x.drawImage(v, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data;
      let escuro = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 60 && Math.abs(d[i + 1] - 128) < 30 && Math.abs(d[i + 2] - 61) < 35) escuro++; return escuro; }, Buffer.from(bytes).toString('base64'));
    assert.ok(n > 5000, `o verde do tema não apareceu no vídeo (${n} pixels)`);
  } finally { await app.fechar(); }
});
