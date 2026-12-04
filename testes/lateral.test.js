// Critérios do #37: a caneta fica numa coluna ao lado do quadro (fileira no celular em pé), a aula
// num painel no topo, e cada ferramenta da caneta avisa o que faz só no primeiro toque.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir, gravar, salvarDaPrevia } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

// Guarda cada aviso que aparece, para contar quantas vezes um aviso surgiu.
const AVISOS = `window.__avisos = []; document.addEventListener('DOMContentLoaded', () => {
  const t = document.querySelector('#toast');
  new MutationObserver(() => { if (t.textContent) window.__avisos.push(t.textContent); }).observe(t, { subtree: true, childList: true, characterData: true });
});`;

const dentro = (p, sel) => p.evaluate(s => {
  const el = document.querySelector(s); if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth + .5 && r.bottom <= innerHeight + .5;
}, sel);
const aulaSalva = p => p.evaluate(() => JSON.parse(localStorage.getItem('quadro-aulas:v2')).lesson);

// Risca no quadro de um ponto a outro, em frações do palco.
async function riscar(p, x0, y0, x1, y1){
  const r = await p.locator('#cDraw').boundingBox();
  await p.mouse.move(r.x + r.width * x0, r.y + r.height * y0); await p.mouse.down();
  await p.mouse.move(r.x + r.width * x1, r.y + r.height * y1, { steps: 14 }); await p.mouse.up();
}
// Cor média e máxima de regiões de um quadro do vídeo gravado (coordenadas do vídeo).
async function regioesDoVideo(p, bytes, segundo, regioes){
  return p.evaluate(async ({ b64, segundo, regioes }) => {
    const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
    await new Promise((ok, erro) => { v.onloadeddata = ok; v.onerror = () => erro(new Error('vídeo não abriu')); });
    v.currentTime = segundo; await new Promise(ok => { v.onseeked = ok; });
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    const x = c.getContext('2d'); x.drawImage(v, 0, 0);
    return regioes.map(([x0, y0, w, h]) => { const d = x.getImageData(x0, y0, w, h).data, m = [0, 0, 0], mx = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++){ m[k] += d[i + k]; mx[k] = Math.max(mx[k], d[i + k]); }
      return { media: m.map(s => Math.round(s / (d.length / 4))), max: mx }; });
  }, { b64: Buffer.from(bytes).toString('base64'), segundo, regioes });
}

for (const [w, h] of [[1280, 720], [1366, 768], [1920, 1080], [390, 844], [844, 390]]){
  test(`em ${w}x${h}, a caneta fica à mão sem cobrir o quadro`, async () => {
    const app = await abrir(srv.url, { largura: w, altura: h });
    try {
      const p = app.pagina, fileira = w < h;
      for (const s of ['#bEraser', '#bLaser', '#bCarimbo', '#trilho [data-act=undo]', '#trilho [data-act=clear]', '#gEsp .sz[aria-pressed="true"]'])
        assert.ok(await dentro(p, s), `${s} deveria estar à vista`);
      if (fileira){
        assert.ok(await dentro(p, '#bCorAtual'), 'no celular em pé, a cor atual fica na fileira');
        await p.click('#bCorAtual');
        for (let i = 1; i <= 5; i++) assert.ok(await dentro(p, `#pCores .sw:nth-child(${i})`), `a cor ${i} deveria aparecer no balão`);
        await p.keyboard.press('Escape');
      } else for (let i = 1; i <= 5; i++) assert.ok(await dentro(p, `#trilho #gCores .sw:nth-child(${i})`), `a cor ${i} deveria estar na coluna`);
      await p.click('#bCarimbo');
      for (const s of ['V', 'F', 'ok', 'no']) assert.ok(await dentro(p, `[data-stamp="${s}"]`), `o carimbo ${s} deveria aparecer no balão`);
      await p.keyboard.press('Escape');
      const cobre = await p.evaluate(() => { const a = document.querySelector('#trilho').getBoundingClientRect(), b = document.querySelector('#stage').getBoundingClientRect();
        return a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1; });
      assert.strictEqual(cobre, false, 'a caneta não pode ficar por cima do quadro');
      assert.deepStrictEqual(app.erros, []);
    } finally { await app.fechar(); }
  });
}

test('cor, borracha e carimbo da coluna funcionam e aparecem no vídeo gravado', async () => {
  const app = await abrir(srv.url, { largura: 1366, altura: 768 });
  try {
    const p = app.pagina;
    await p.click('#trilho #gCores .sw:nth-child(3)'); // azul
    await p.click('#gEsp .sz[data-size="2"]');
    await riscar(p, .3, .5, .7, .5);
    await p.click('#trilho #gCores .sw:nth-child(1)'); // branco
    await riscar(p, .3, .7, .7, .7);
    await p.click('#bEraser');
    await riscar(p, .45, .7, .55, .7);
    await p.click('#bCarimbo'); await p.click('[data-stamp="V"]');
    const r = await p.locator('#cDraw').boundingBox();
    await p.mouse.click(r.x + r.width * .2, r.y + r.height * .3);
    const { bytes } = await gravar(p, 1.5);
    const [azul, apagado, branco, carimbo] = await regioesDoVideo(p, bytes, 1, [[900, 530, 120, 20], [930, 746, 60, 20], [650, 746, 60, 20], [354, 294, 60, 60]]);
    assert.ok(azul.media[2] > azul.media[0] + 40 && azul.max[2] > 200, `o traço azul deveria estar no vídeo: ${JSON.stringify(azul)}`);
    assert.ok(branco.max.every(v => v > 170), `o traço branco deveria estar no vídeo: ${JSON.stringify(branco)}`);
    assert.ok(apagado.max.every(v => v < 120), `a borracha deveria ter apagado o meio do traço branco: ${JSON.stringify(apagado)}`);
    assert.ok(carimbo.max[1] > 170 && carimbo.max[1] > carimbo.max[0] + 20, `o carimbo V verde deveria estar no vídeo: ${JSON.stringify(carimbo)}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('o painel Aula carrega texto colado, aula modelo e arquivo, e o JSON fica no Avançado', async () => {
  const app = await abrir(srv.url, { largura: 1366, altura: 768 });
  try {
    const p = app.pagina;
    await p.click('#bAula');
    await p.fill('#taTexto', 'Questão 7 — Cebraspe\nO enunciado da questão.');
    await p.click('#bTextoAplicar');
    assert.strictEqual((await aulaSalva(p)).cenas[0].titulo, 'Questão 7 — Cebraspe');
    assert.strictEqual(await p.textContent('#nomeAula'), 'Questão 7 — Cebraspe', 'o topo mostra o nome da aula');
    assert.strictEqual(await p.isVisible('#pAula'), false, 'o painel fecha ao mostrar no quadro');

    await p.click('#bAula'); await p.click('[data-act="modelo"]');
    assert.strictEqual((await aulaSalva(p)).meta.titulo, 'O que é e o que não é proposição');

    await p.click('#bAula');
    const escolha = p.waitForEvent('filechooser'); await p.click('#pAula [data-act="load"]');
    await (await escolha).setFiles({ name: 'aula.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ meta: { titulo: 'Do arquivo' }, cenas: [{ titulo: 'A', passos: [] }] })) });
    await p.waitForFunction(() => JSON.parse(localStorage.getItem('quadro-aulas:v2')).lesson.meta.titulo === 'Do arquivo');

    await p.click('#bAula'); await p.click('#pAula [data-act="export"]');
    assert.strictEqual(await p.isVisible('#mJson'), true, 'o Avançado abre a janela do JSON');
    assert.strictEqual(JSON.parse(await p.inputValue('#taJson')).meta.titulo, 'Do arquivo');
    for (const s of ['jsonApply', 'jsonCopy', 'jsonDownload']) assert.strictEqual(await p.isVisible(`#mJson [data-act="${s}"]`), true);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('formato e tema mostram a opção atual, trocam com um toque e o formato trava gravando', async () => {
  const app = await abrir(srv.url, { largura: 1366, altura: 768 });
  try {
    const p = app.pagina, atual = () => p.textContent('#segFormato [aria-pressed="true"]');
    assert.strictEqual(await atual(), '16:9');
    await p.click('#segFormato [data-f="9:16"]');
    assert.strictEqual(await atual(), '9:16');
    const tema = await p.textContent('#nomeTema');
    await p.click('#bTheme'); await p.click('#gTemas [data-tema="folha-de-prova"]'); await p.keyboard.press('Escape');
    assert.notStrictEqual(await p.textContent('#nomeTema'), tema, 'o tema deveria trocar');
    await p.keyboard.press('g');
    await p.waitForFunction(() => document.body.classList.contains('gravando'), null, { timeout: 15000 });
    await p.click('#segFormato [data-f="16:9"]');
    assert.strictEqual(await atual(), '9:16', 'gravando, o formato não troca');
    assert.match(await p.textContent('#toast'), /Termine a gravação/);
    await p.keyboard.press('g'); await salvarDaPrevia(p);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('cada ferramenta da caneta avisa o que faz só no primeiro toque, e o aviso não volta ao reabrir', async () => {
  const app = await abrir(srv.url, { largura: 1366, altura: 768, antes: AVISOS });
  try {
    const p = app.pagina, contar = re => p.evaluate(r => window.__avisos.filter(t => new RegExp(r).test(t)).length, re);
    await p.click('#bLaser');
    assert.strictEqual(await contar('Apontar: o traço some'), 1, 'o primeiro toque avisa');
    await p.click('#bLaser'); await p.click('#bLaser');
    assert.strictEqual(await contar('Apontar: o traço some'), 1, 'os toques seguintes não avisam de novo');
    await p.click('#bEraser');
    assert.strictEqual(await contar('Borracha: passe sobre'), 1, 'cada ferramenta tem o seu aviso');
    await p.reload(); await p.waitForTimeout(500);
    await p.click('#bLaser'); await p.click('#bEraser');
    assert.strictEqual(await contar('Apontar: o traço some|Borracha: passe sobre'), 0, 'ao reabrir, os avisos vistos não voltam');
    await p.click('[data-act=undo]');
    assert.strictEqual(await contar('Desfazer: apaga'), 1, 'uma ferramenta ainda não tocada avisa');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('Mesa, tela cheia e ajuda ficam acessíveis no computador e no celular', async () => {
  for (const [w, h] of [[1366, 768], [390, 844]]){
    const app = await abrir(srv.url, { largura: w, altura: h });
    try {
      const p = app.pagina;
      assert.ok(await dentro(p, '[data-act="help"]'), `a ajuda fica sempre no topo, em ${w}x${h}`);
      if (w < 900) await p.click('#bMais'); // no celular, Mesa e tela cheia moram nas ações do painel Mais (#69)
      for (const s of ['#bMesa', '[data-act="full"]']) assert.ok(await dentro(p, s), `${s} deveria estar à vista em ${w}x${h}`);
      if (w < 900) await p.click('#bMais');
      await p.click('[data-act="help"]');
      assert.strictEqual(await p.isVisible('#mHelp'), true, 'a ajuda abre');
      assert.deepStrictEqual(app.erros, []);
    } finally { await app.fechar(); }
  }
});

test('atalhos não disparam ao digitar no painel, a tela limpa esconde topo e caneta, e a Mesa só mostra a caneta', async () => {
  const app = await abrir(srv.url, { largura: 1366, altura: 768 });
  try {
    const p = app.pagina;
    const tema = await p.textContent('#nomeTema');
    await p.click('#bAula'); await p.keyboard.type('texto com t e a');
    assert.strictEqual(await p.textContent('#nomeTema'), tema, 'digitar "t" no painel não troca o tema');
    assert.strictEqual(await p.textContent('#segFormato [aria-pressed="true"]'), '16:9', 'digitar "a" no painel não troca o formato');
    assert.strictEqual(await p.inputValue('#inTitulo'), 'texto com t e a', 'o painel abre com o foco no título');
    await p.keyboard.press('Escape');
    await p.keyboard.press('t');
    assert.notStrictEqual(await p.textContent('#nomeTema'), tema, 'fora do painel, a tecla T continua trocando o tema');
    await p.keyboard.press('h');
    assert.strictEqual(await p.isVisible('#topo'), false, 'a tela limpa esconde o topo');
    assert.strictEqual(await p.isVisible('#trilho'), false, 'a tela limpa esconde a caneta');
    await p.keyboard.press('h');
    await p.evaluate(() => document.body.classList.add('mesa'));
    assert.strictEqual(await p.isVisible('#topo'), false, 'na Mesa o topo some: quem conduz a aula é o quadro');
    assert.strictEqual(await p.isVisible('#trilho #gCores .sw'), true, 'na Mesa a caneta continua');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
