// Critérios do #48: o texto do quadro sai legível no celular. A letra é a Lexend (sem internet, uma
// sem serifa do sistema); cena curta cresce até encher o quadro e, com a dinamite no cartão, para
// acima do pavio; cena longa continua cabendo; o título pode ter outra cor (cor_titulo).
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir, gravar } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const PERGUNTA = 'O presidente pode sair do país por qualquer tempo sem licença?';
const CURTA = { meta: { titulo: 'Legível', formato: '9:16' }, cenas: [{ id: 'q', titulo: 'CEBRASPE · 2015', passos: [
  { tipo: 'item', texto: PERGUNTA }] }] };
// Sem o limite do pavio, esta pergunta desce até ele (foi medido assim): o teste pega a falta do limite.
const COM_DINAMITE = { meta: { titulo: 'Legível', formato: '9:16' }, cenas: [{ id: 'q', titulo: 'CEBRASPE · 2015', passos: [
  { tipo: 'item', texto: 'O presidente pode sair do país por qualquer tempo sem licença do Congresso Nacional durante o mandato?' }, { tipo: 'dinamite', texto: 'Errado', cor: 'coral', segundos: 10 }] }] };
const LONGA = formato => ({ meta: { titulo: 'Longa', formato }, cenas: [{ id: 'l', titulo: 'Uma cena comprida', passos:
  Array.from({ length: 8 }, (_, k) => ({ tipo: 'item', texto: `Item ${k + 1}: um enunciado comprido de prova, com várias palavras, para ocupar mais de uma linha do quadro.` })) }] });

// O cartão no vídeo de 1080x1920 (o mesmo do cartao.test.js).
const K = { x: 65, y: 691, w: 950, h: 534 };

async function carregar(p, aula){
  await p.click('#bAula'); await p.click('#pAula [data-act="export"]');
  await p.fill('#taJson', JSON.stringify(aula)); await p.click('[data-act="jsonApply"]');
  await p.waitForTimeout(300);
}
async function modoCartao(p){
  await p.keyboard.press('w'); await p.waitForTimeout(1500);
  await p.keyboard.press('d'); await p.waitForTimeout(1200);
  assert.strictEqual(await p.evaluate(() => document.body.classList.contains('cartao')), true, 'o modo cartão não ligou');
}
async function mostrarTudo(p, n){ for (let i = 0; i < n; i++){ await p.keyboard.press('ArrowRight'); await p.waitForTimeout(150); } await p.waitForTimeout(1200); }

// Lê uma imagem (captura do palco ou quadro do vídeo), redimensionada para largura x altura, e
// devolve, por linha da região, quantos pixels são giz claro (o texto) e quantos têm a cor da corda
// do pavio. Também conta os pixels azuis da região "titulo", quando pedida.
async function analisar(p, fonte, largura, altura, reg){
  return p.evaluate(async ({ fonte, largura, altura, reg }) => {
    const c = document.createElement('canvas'); c.width = largura; c.height = altura; const x = c.getContext('2d');
    const bytes = b64 => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
    if (fonte.png){
      const img = new Image(); img.src = 'data:image/png;base64,' + fonte.png; await img.decode(); x.drawImage(img, 0, 0, largura, altura);
    } else {
      const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([bytes(fonte.mp4)], { type: 'video/mp4' }));
      await new Promise((ok, erro) => { v.onloadeddata = ok; v.onerror = () => erro(new Error('vídeo não abriu')); });
      v.currentTime = fonte.t; await new Promise(ok => { v.onseeked = ok; }); x.drawImage(v, 0, 0, largura, altura);
    }
    const d = x.getImageData(reg.x, reg.y, reg.w, reg.h).data, giz = [], corda = [];
    for (let r = 0; r < reg.h; r++){
      let g = 0, k = 0;
      for (let q = 0; q < reg.w; q++){
        const i = (r * reg.w + q) * 4, R = d[i], G = d[i + 1], B = d[i + 2];
        if (R > 170 && G > 170 && B > 150 && Math.max(R, G, B) - Math.min(R, G, B) < 45) g++;
        if (R > 130 && G > 95 && B < 165 && R - B > 45 && R - G < 70) k++; // a corda clara da arte/corda.webp
      }
      giz.push(g); corda.push(k);
    }
    let azul = 0;
    if (reg.titulo){ const t = reg.titulo, e = x.getImageData(t.x, t.y, t.w, t.h).data;
      for (let i = 0; i < e.length; i += 4) if (e[i + 2] > 200 && e[i + 2] > e[i] + 60) azul++; }
    return { giz, corda, azul };
  }, { fonte, largura, altura, reg });
}
// Última linha da região com texto (pelo menos 40 pixels de giz) e primeira linha do pavio na metade de baixo.
const fimDoTexto = a => { for (let r = a.giz.length - 1; r >= 0; r--) if (a.giz[r] >= 40) return r; return -1; };
const topoDoPavio = a => { for (let r = Math.floor(a.corda.length / 2); r < a.corda.length; r++) if (a.corda[r] >= 20) return r; return -1; };
// Com o pavio no cartão, o texto é procurado só acima dele: o brilho da corda clara tem a cor do giz, e a
// compressão do vídeo às vezes juntava pixels bastantes para a corda contar como texto. A folga de 30
// linhas é maior que o vão entre duas linhas de texto, para o texto que passe por trás da corda ser pego.
const FOLGA = 30;
const fimAcimaDe = (a, pavio) => { for (let r = pavio - 1; r >= 0; r--) if (a.giz[r] >= 40) return r; return -1; };
const palco = async p => ({ png: (await (await p.$('#stage')).screenshot()).toString('base64') });

test('a letra do quadro é a Lexend, e sem ela cai numa sem serifa', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    const pilha = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--quadro').trim());
    assert.match(pilha, /^Lexend,/, `a primeira letra do quadro deveria ser a Lexend: ${pilha}`);
    assert.match(pilha, /sans-serif$/, `sem a Lexend, o quadro deveria cair numa sem serifa: ${pilha}`);
    assert.doesNotMatch(pilha, /cursive|Kalam/i, `a pilha não deveria ter letra cursiva: ${pilha}`);
    const href = await p.evaluate(() => [...document.querySelectorAll('link[rel="stylesheet"]')].map(l => l.href).join(' '));
    assert.match(href, /family=Lexend/, 'a página deveria carregar a Lexend');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('pergunta curta enche o cartão, na tela e no vídeo', async () => {
  const app = await abrir(srv.url, { largura: 430, altura: 932 });
  try {
    const p = app.pagina;
    await carregar(p, CURTA); await modoCartao(p); await mostrarTudo(p, 1);
    const tela = await analisar(p, await palco(p), 1080, 1920, K);
    assert.ok(fimDoTexto(tela) > K.h * .65, `na tela, o texto termina a ${(fimDoTexto(tela) / K.h).toFixed(2)} da altura do cartão`);
    // a gravação volta ao início da cena (#68): a pergunta é escrita de novo, já gravando
    const { bytes } = await gravar(p, 1.5, () => mostrarTudo(p, 1));
    const video = await analisar(p, { mp4: Buffer.from(bytes).toString('base64'), t: 2.4 }, 1080, 1920, K);
    assert.ok(fimDoTexto(video) > K.h * .65, `no vídeo, o texto termina a ${(fimDoTexto(video) / K.h).toFixed(2)} da altura do cartão`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('com a dinamite, o texto enche o cartão e para acima do pavio, na tela e no vídeo', async () => {
  const app = await abrir(srv.url, { largura: 430, altura: 932 });
  try {
    const p = app.pagina;
    await carregar(p, COM_DINAMITE); await modoCartao(p); await mostrarTudo(p, 2);
    const confere = (a, onde) => {
      const pavio = topoDoPavio(a), fim = fimAcimaDe(a, pavio);
      assert.ok(pavio > 0, `${onde}: o pavio deveria aparecer na base do cartão`);
      assert.ok(fim > K.h * .6, `${onde}: o texto termina a ${(fim / K.h).toFixed(2)} da altura do cartão`);
      assert.ok(fim < pavio - FOLGA, `${onde}: o texto (até a linha ${fim}) encosta no pavio (linha ${pavio})`);
    };
    confere(await analisar(p, await palco(p), 1080, 1920, K), 'na tela');
    // a gravação volta ao início da cena (#68): a pergunta é escrita de novo, com o pavio ainda apagado
    const { bytes } = await gravar(p, 1.5, () => mostrarTudo(p, 1));
    confere(await analisar(p, { mp4: Buffer.from(bytes).toString('base64'), t: 2.4 }, 1080, 1920, K), 'no vídeo');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

// Fundo útil do quadro em cada formato (o index.html deixa 40 px no 16:9 e 10% da altura no 9:16, além da moldura).
for (const [formato, W, H, fundo] of [['16:9', 1920, 1080, 1080 - 26 - 40], ['9:16', 1080, 1920, 1920 - 26 - 192]]){
  test(`cena longa continua cabendo no quadro (${formato})`, async () => {
    const app = await abrir(srv.url);
    try {
      const p = app.pagina;
      await carregar(p, LONGA(formato)); await mostrarTudo(p, 8);
      // só a metade esquerda: à direita, embaixo, fica a área livre da câmera
      const a = await analisar(p, await palco(p), W, H, { x: 0, y: 0, w: W / 2, h: H });
      const fim = fimDoTexto(a);
      assert.ok(fim > H * .6, `o texto deveria descer pelo quadro, e termina a ${(fim / H).toFixed(2)} da altura`);
      assert.ok(fim <= fundo + 10, `o texto passou do fundo útil do quadro (linha ${fim}, fundo ${fundo})`);
      assert.deepStrictEqual(app.erros, []);
    } finally { await app.fechar(); }
  });
}

test('o título sai na cor de cor_titulo, e branco sem ela', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    const reg = { x: 0, y: 0, w: 4, h: 4, titulo: { x: 100, y: 80, w: 700, h: 100 } };
    const azul = async cor => {
      const aula = { meta: { titulo: 'Cor', formato: '16:9' }, cenas: [{ id: 't', titulo: 'CEBRASPE · MPOG · 2015', ...(cor ? { cor_titulo: cor } : {}), passos: [{ tipo: 'item', texto: 'Um item.' }] }] };
      await carregar(p, aula); await p.waitForTimeout(400);
      return (await analisar(p, await palco(p), 1920, 1080, reg)).azul;
    };
    const semCor = await azul(null), comAzul = await azul('azul');
    assert.ok(semCor < 50, `sem cor_titulo, o título deveria ser branco (pixels azuis: ${semCor})`);
    assert.ok(comAzul > 800, `com cor_titulo azul, o título deveria sair azul (pixels azuis: ${comAzul})`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
