// Critérios do #56: o modelo "Alternativas com eliminação". As linhas "A)" a "E)" viram alternativas, e
// as marcadas com * caem na contagem, riscadas uma a uma; no estouro, a faixa "Comenta a letra 👇"
// aparece na base do cartão e o resto não some. Sem alternativas ou sem marcação, um aviso.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const TITULO = 'CEBRASPE · MPOG · 2015';
const QUESTAO = ['Sobre a ausência do presidente da República do país, assinale a correta.',
  'A) Pode sair por qualquer tempo, sem licença *', 'B) Precisa de licença se passar de 15 dias',
  'C) Nunca precisa de licença do Congresso *', 'D) Depende só de autorização do Senado'].join('\n');
const aulaSalva = p => p.evaluate(() => JSON.parse(localStorage.getItem('quadro-aulas:v2')).lesson);
async function inserir(p, titulo, questao){
  await p.click('#bAula'); await p.click('#segModelo [data-modelo="alternativas"]');
  await p.fill('#inTitulo', titulo); await p.fill('#taTexto', questao);
  await p.click('#bTextoAplicar'); await p.waitForTimeout(300);
}
// O que o cMain mostra: as faixas horizontais com risco coral (uma por linha riscada, de cima para
// baixo), o texto claro da metade de cima e o âmbar da faixa na base (os 15% de baixo do cartão).
const blocos = p => p.evaluate(() => {
  const c = document.querySelector('#cMain'), W = c.width, H = c.height, d = c.getContext('2d').getImageData(0, 0, W, H).data;
  const coralNaLinha = new Array(H).fill(0); let claroCima = 0, ambarBase = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){ const i = (y * W + x) * 4, [r, g, b, a] = [d[i], d[i + 1], d[i + 2], d[i + 3]]; if (a < 150) continue;
    if (r > 230 && g > 120 && g < 175 && b > 100 && b < 150) coralNaLinha[y]++;
    else if (r > 200 && g > 200 && b > 190 && y < H * .45) claroCima++;
    else if (r > 215 && g > 130 && g < 185 && b < 60 && y > H * .85) ambarBase++; }
  const riscos = []; let ini = -1;
  for (let y = 0; y <= H; y++){ const tem = y < H && coralNaLinha[y] > W * .08; if (tem && ini < 0) ini = y; if (!tem && ini >= 0){ riscos.push(Math.round((ini + y) / 2 / H * 100)); ini = -1; } }
  return { riscos, claroCima, ambarBase };
});

test('o texto com alternativas vira a aula do modelo, e a escolha fica guardada', async () => {
  const app = await abrir(srv.url, { largura: 600, altura: 1100 });
  try {
    const p = app.pagina;
    await inserir(p, TITULO, QUESTAO);
    const passos = (await aulaSalva(p)).cenas[0].passos;
    assert.deepStrictEqual(passos.map(s => [s.tipo, !!s.cai]), [['item', false], ['item', true], ['item', false], ['item', true], ['item', false], ['dinamite', false]]);
    assert.strictEqual(passos[1].texto, 'A) Pode sair por qualquer tempo, sem licença', 'o asterisco sai do texto');
    assert.deepStrictEqual([passos[5].texto, passos[5].desfecho, passos[5].segundos], ['Comenta a letra 👇', 'faixa', 10]);
    await p.reload(); await p.waitForTimeout(500); await p.click('#bAula');
    assert.strictEqual(await p.getAttribute('#segModelo [data-modelo="alternativas"]', 'aria-pressed'), 'true');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('a contagem risca as marcadas uma a uma, e no estouro a faixa aparece sem apagar o resto', async () => {
  const app = await abrir(srv.url, { largura: 600, altura: 1100 });
  try {
    const p = app.pagina;
    await inserir(p, TITULO, QUESTAO);
    await p.keyboard.press('d'); await p.waitForTimeout(800);
    await p.keyboard.press('ArrowRight'); // acende a contagem de 10 s: a A cai aos 3,3 s e a C aos 6,7 s
    await p.waitForTimeout(4600);
    const b1 = await blocos(p);
    assert.ok(b1.riscos.length >= 1, `a A deveria estar riscada: ${JSON.stringify(b1)}`);
    await p.waitForTimeout(3400);
    const b2 = await blocos(p);
    assert.ok(b2.riscos.length > b1.riscos.length && Math.min(...b2.riscos.slice(b1.riscos.length)) > Math.max(...b1.riscos),
      `a C, abaixo da A, deveria ter sido riscada depois: ${JSON.stringify([b1, b2])}`);
    await p.waitForTimeout(3000); // estouro
    const b3 = await blocos(p);
    assert.strictEqual(b3.riscos.length, b2.riscos.length, `B e D não são riscadas: ${JSON.stringify(b3)}`);
    assert.ok(b3.ambarBase > 2000, `a faixa "Comenta a letra" deveria aparecer na base: ${JSON.stringify(b3)}`);
    assert.ok(b3.claroCima > b1.claroCima * .7, `o enunciado continua no cartão: ${JSON.stringify([b1, b3])}`);
    await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(500);
    const b4 = await blocos(p);
    assert.ok(!b4.riscos.length && b4.ambarBase < 100, `voltar um passo desfaz os riscos e a faixa: ${JSON.stringify(b4)}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('sem alternativas ou sem marcação, o app avisa e mantém a aula', async () => {
  const app = await abrir(srv.url, { largura: 600, altura: 1100 });
  try {
    const p = app.pagina, antes = await p.textContent('#nomeAula');
    for (const q of ['Só um enunciado, sem alternativas.', QUESTAO.replace(/ \*/g, '')]){
      await inserir(p, TITULO, q);
      assert.match(await p.textContent('#toast'), /alternativa|\*/i);
      assert.strictEqual(await p.textContent('#nomeAula'), antes);
      await p.keyboard.press('Escape');
    }
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
