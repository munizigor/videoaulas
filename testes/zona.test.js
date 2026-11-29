// Critérios do #23: no 9:16, uma camada só na tela mostra as faixas que o Instagram e o TikTok
// cobrem com a própria interface, e o app avisa quando o conteúdo invade a base ou as laterais.
// Faixas da Meta (Reels), em 1080x1920: topo 14%, base 35%, laterais 6%.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir, gravar, corDaTela } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

// Aula de teste no 9:16: a primeira cena é curta e fica acima da faixa da base; a segunda tem
// itens que descem até ela. Gravada no armazenamento antes de o app abrir.
const itens = n => Array.from({ length: n }, (_, i) => ({ tipo: 'item', texto: `Item ${i + 1} da lista, com um texto de uma linha só` }));
const AULA = { meta: { titulo: 'Zona', disciplina: 'Teste', formato: '9:16', tema: 'quadro-negro' },
  cenas: [{ id: 'curta', titulo: 'Cena curta', passos: itens(2) }, { id: 'longa', titulo: 'Cena longa', passos: itens(14) }] };
const comAula = (extra = '') => `(() => { if (!sessionStorage.getItem('aula-posta')){ sessionStorage.setItem('aula-posta', '1');
  localStorage.setItem('quadro-aulas:v2', ${JSON.stringify(JSON.stringify({ lesson: AULA, theme: 'quadro-negro', format: '9:16', cartao: false }))}); ${extra} } })();`;

const vermelho = c => c[0] > c[1] + 25 && c[0] > c[2] + 25;
// Retângulo da tela no meio da faixa da base (entre 80% e 90% da altura do palco).
async function naBase(p){ const r = await p.locator('#stage').boundingBox(); return [r.x + r.width * .3, r.y + r.height * .8, r.width * .4, r.height * .1]; }
const avisoZona = p => p.evaluate(() => { const t = document.querySelector('#toast'); return t.classList.contains('on') && /faixa/.test(t.textContent) ? t.textContent : null; });
const visivel = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; }, sel);

test('no 9:16 a tecla Y mostra e esconde as faixas; no 16:9 o botão some', async () => {
  const app = await abrir(srv.url, { antes: comAula() });
  try {
    const p = app.pagina;
    assert.strictEqual(await visivel(p, '#bZona'), true, 'no 9:16 o botão aparece');
    const antes = await corDaTela(p, ...await naBase(p));
    assert.ok(!vermelho(antes), `sem a camada a base não é vermelha: ${antes}`);
    await p.keyboard.press('y'); await p.waitForTimeout(300);
    const ligada = await corDaTela(p, ...await naBase(p));
    assert.ok(vermelho(ligada), `com a camada a base fica avermelhada: ${ligada}`);
    assert.strictEqual(await p.evaluate(() => document.querySelector('#bZona').getAttribute('aria-pressed')), 'true');
    await p.keyboard.press('y'); await p.waitForTimeout(300);
    assert.ok(!vermelho(await corDaTela(p, ...await naBase(p))), 'desligar some com a camada');
    await p.keyboard.press('y'); await p.keyboard.press('a'); await p.waitForTimeout(500); // liga e vai para o 16:9
    assert.strictEqual(await visivel(p, '#bZona'), false, 'no 16:9 o botão não aparece');
    assert.strictEqual(await visivel(p, '#zonaRedes'), false, 'no 16:9 a camada não aparece');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('a camada aparece na tela, mas nenhum pixel dela entra no vídeo', async () => {
  const app = await abrir(srv.url, { antes: comAula() });
  try {
    const p = app.pagina;
    await p.keyboard.press('y'); await p.waitForTimeout(300);
    assert.ok(vermelho(await corDaTela(p, ...await naBase(p))), 'a camada precisa estar ligada na tela');
    const { bytes } = await gravar(p, 2);
    const cor = await p.evaluate(async b64 => {
      const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
      await new Promise((ok, erro) => { v.onloadeddata = ok; v.onerror = () => erro(new Error('vídeo não abriu')); });
      v.currentTime = 1; await new Promise(ok => { v.onseeked = ok; });
      const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const x = c.getContext('2d'); x.drawImage(v, 0, 0);
      const d = x.getImageData(320, 1540, 440, 190).data, m = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += d[i + k];
      return m.map(s => Math.round(s / (d.length / 4)));
    }, Buffer.from(bytes).toString('base64'));
    assert.ok(!vermelho(cor), `a faixa da base no vídeo não pode ter a camada: ${cor}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('a cena que desce até a faixa da base gera o aviso; a cena curta, não', async () => {
  const app = await abrir(srv.url, { antes: comAula() });
  try {
    const p = app.pagina;
    await p.waitForTimeout(1500);
    assert.strictEqual(await avisoZona(p), null, 'a cena curta não invade a faixa');
    for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowRight'); // dois itens e a troca de cena
    await p.waitForFunction(() => /faixa/.test(document.querySelector('#toast').textContent) && document.querySelector('#toast').classList.contains('on'), null, { timeout: 5000 });
    assert.match(await avisoZona(p), /base/);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('modo cartão: arrastar o cartão até a base gera o aviso; trazer de volta tira', async () => {
  const app = await abrir(srv.url, { antes: comAula("localStorage.setItem('quadro-aulas:cartaoY', '0.36');") });
  try {
    const p = app.pagina;
    await p.keyboard.press('d'); await p.waitForTimeout(1500);
    assert.strictEqual(await avisoZona(p), null, 'no meio, o cartão fica fora da faixa');
    const alca = await p.locator('#alcaCartao').boundingBox(), palco = await p.locator('#stage').boundingBox();
    const x = alca.x + alca.width / 2, y = alca.y + alca.height / 2;
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x, y + palco.height * .5, { steps: 10 }); await p.mouse.up();
    await p.waitForFunction(() => /faixa/.test(document.querySelector('#toast').textContent) && document.querySelector('#toast').classList.contains('on'), null, { timeout: 5000 });
    assert.match(await avisoZona(p), /base/);
    const a2 = await p.locator('#alcaCartao').boundingBox();
    await p.mouse.move(x, a2.y + a2.height / 2); await p.mouse.down(); await p.mouse.move(x, y, { steps: 10 }); await p.mouse.up();
    await p.waitForTimeout(400);
    assert.strictEqual(await avisoZona(p), null, 'de volta ao meio, o aviso some');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('a escolha de mostrar as faixas fica guardada ao reabrir o app', async () => {
  const app = await abrir(srv.url, { antes: comAula() });
  try {
    const p = app.pagina;
    await p.keyboard.press('y'); await p.waitForTimeout(300);
    await p.reload(); await p.waitForFunction(() => document.querySelector('#status').textContent.length > 0);
    assert.strictEqual(await visivel(p, '#zonaRedes'), true, 'depois de reabrir, a camada continua ligada');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
