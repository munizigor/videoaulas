// Critérios do #62: os três estilos do protótipo (#53) entram como temas, ao lado do quadro-negro e do
// quadro-branco. A tecla T passa pelos quatro; no cartão, a contagem usa o objeto do tema (TNT,
// cronômetro de fiscal ou números), o desfecho segue o estilo do tema e o trecho marcado com {{ }}
// ganha o destaque dele; a cor de destaque fica guardada no aparelho.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir, gravar, corDaTela } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const ORDEM = ['Quadro-negro', 'Quadro-branco', 'Folha de prova', 'Placa de alerta'];
const AULA = tema => JSON.stringify({ meta: { titulo: 'Teste', formato: '9:16', tema }, cenas: [{ id: 'c1', titulo: 'CEBRASPE · 2015', passos: [
  { tipo: 'item', texto: 'O presidente pode sair do país {{por qualquer tempo}} sem licença?' },
  { tipo: 'dinamite', texto: 'Resposta nos comentários', cor: 'coral', segundos: 2 }] }] });

// Carrega a aula pelo campo da questão (sem título, o JSON colado vira a aula) e liga o cartão.
async function carregar(p, tema){
  await p.click('#bAula'); await p.fill('#inTitulo', ''); await p.fill('#taTexto', AULA(tema));
  await p.click('#bTextoAplicar'); await p.waitForTimeout(300);
  if (!(await p.evaluate(() => document.body.classList.contains('cartao')))){ await p.keyboard.press('d'); await p.waitForTimeout(800); } // D liga e desliga
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1500); // a questão e o trecho marcado
}
// Conta, num canvas, os pixels de cada família de cor.
const contar = (p, sel) => p.evaluate(sel => {
  const c = document.querySelector(sel), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = { tnt: 0, branco: 0, ambar: 0, azul: 0, marca: 0 };
  for (let i = 0; i < d.length; i += 4){ const [r, g, b, a] = [d[i], d[i + 1], d[i + 2], d[i + 3]];
    if (a >= 120 && a < 200 && r > 215 && g > 130 && g < 185 && b < 60){ n.marca++; continue; } // marca-texto translúcido na cor de destaque
    if (a < 200) continue;
    if (r > 150 && g < 80 && b < 60) n.tnt++;
    else if (r > 235 && g > 235 && b > 235) n.branco++;
    else if (r > 215 && g > 130 && g < 185 && b < 60) n.ambar++;
    else if (b > 200 && r < 70 && g > 70 && g < 130) n.azul++; }
  return n;
}, sel);
const claroQuente = c => c[0] > 230 && c[1] > 225 && c[0] > c[2] + 6;
const escuro = c => c.every(v => v < 40);
const ambar = c => c[0] > 215 && c[1] > 130 && c[1] < 185 && c[2] < 70;

test('a tecla T passa pelos quatro temas, e o tema vale na tela e na gravação', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina, nomes = [];
    for (let k = 0; k < 5; k++){ nomes.push(await p.textContent('#nomeTema')); await p.keyboard.press('t'); await p.waitForTimeout(150); }
    assert.deepStrictEqual(nomes, [...ORDEM, ORDEM[0]]);
    const s = await p.locator('#cBg').boundingBox(), fundo = () => corDaTela(p, s.x + s.width * .2, s.y + s.height * .955, 14, 10);
    await p.keyboard.press('t'); await p.waitForTimeout(200); // depois das cinco trocas, estava no quadro-branco
    assert.ok(claroQuente(await fundo()), `a folha de prova é papel claro: ${await fundo()}`);
    const { bytes } = await gravar(p, 2);
    const cor = await p.evaluate(async b64 => {
      const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
      await new Promise(ok => { v.onloadeddata = ok; }); v.currentTime = 1; await new Promise(ok => { v.onseeked = ok; });
      const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const x = c.getContext('2d'); x.drawImage(v, 0, 0);
      const d = x.getImageData(c.width / 2 - 20, c.height * .955, 40, 10).data, m = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += d[i + k]; return m.map(t => Math.round(t / (d.length / 4)));
    }, Buffer.from(bytes).toString('base64'));
    assert.ok(claroQuente(cor), `a gravação também sai na folha de prova: ${cor}`);
    await p.keyboard.press('t'); await p.waitForTimeout(200);
    assert.ok(escuro(await fundo()), `a placa de alerta é escura: ${await fundo()}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('no cartão, a contagem usa o objeto do tema: TNT, cronômetro de fiscal ou números com a barra', async () => {
  const app = await abrir(srv.url, { largura: 600, altura: 1100 });
  try {
    const p = app.pagina, vistos = {};
    for (const tema of ['quadro-negro', 'folha-de-prova', 'placa-de-alerta']){
      await carregar(p, tema);
      await p.keyboard.press('ArrowRight'); await p.waitForTimeout(700); // acende a contagem
      vistos[tema] = await contar(p, '#cDin');
      await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(200);
    }
    const { 'quadro-negro': tnt, 'folha-de-prova': cron, 'placa-de-alerta': num } = vistos, txt = JSON.stringify(vistos);
    assert.ok(tnt.tnt > 300, `o quadro-negro conta com o TNT: ${txt}`);
    assert.ok(cron.tnt < 300 && cron.ambar > 200, `a folha de prova conta com o cronômetro (o vermelho é só o ponteiro), e o setor já andou na cor de destaque: ${txt}`);
    assert.ok(num.tnt < 50 && num.branco > 1500 && num.ambar > 300, `a placa de alerta conta com os números e a barra: ${txt}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('o desfecho e o trecho marcado seguem o tema, e a cor de destaque fica guardada', async () => {
  const app = await abrir(srv.url, { largura: 600, altura: 1100 });
  try {
    const p = app.pagina;
    await carregar(p, 'folha-de-prova');
    assert.ok((await contar(p, '#cMain')).marca > 400, 'na folha de prova, o trecho marcado ganha o marca-texto');
    await carregar(p, 'quadro-negro');
    assert.ok((await contar(p, '#cMain')).marca + (await contar(p, '#cMain')).ambar < 50, 'no quadro-negro o trecho só é sublinhado');
    await carregar(p, 'placa-de-alerta');
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(3600); // a contagem de 2 s e o estouro
    const k = await p.locator('#cMain').boundingBox(), meio = await corDaTela(p, k.x + k.width * .1, k.y + k.height * .5, 12, 12);
    assert.ok(ambar(meio), `na placa de alerta, o desfecho pinta o cartão com a cor de destaque: ${meio}`);
    // a cor de destaque muda no balão Aparência, junto do tema, e fica guardada
    await p.click('#bTheme'); await p.click('[data-act="destaque"][data-cor="#2563eb"]'); await p.keyboard.press('Escape');
    await p.reload(); await p.waitForTimeout(800);
    await p.click('#bTheme');
    assert.strictEqual(await p.getAttribute('[data-act="destaque"][data-cor="#2563eb"]', 'aria-pressed'), 'true');
    await p.keyboard.press('Escape');
    assert.ok((await contar(p, '#cBg')).azul > 300, 'a faixa de atenção da placa de alerta fica na cor escolhida');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
