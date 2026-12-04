// Critérios do #52: o professor insere a questão em dois campos (título e questão) e escolhe o
// modelo, sem montar JSON. "Contagem e resposta nos comentários" põe a dinamite de 8 segundos com
// "Resposta nos comentários 👇"; a escolha fica guardada; o caminho antigo continua valendo.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const TITULO = 'CEBRASPE · MPOG · 2015';
const QUESTAO = 'O presidente da República poderá ausentar-se do país por qualquer tempo, independentemente da obtenção de licença junto ao Congresso Nacional?';
const aulaSalva = p => p.evaluate(() => JSON.parse(localStorage.getItem('quadro-aulas:v2')).lesson);
const status = p => p.textContent('#status');
async function inserir(p, titulo, questao, modelo){
  await p.click('#bAula');
  await p.fill('#inTitulo', titulo); await p.fill('#taTexto', questao);
  if (modelo) await p.click(`#segModelo [data-modelo="${modelo}"]`);
  await p.click('#bTextoAplicar'); await p.waitForTimeout(200);
}

test('com "Só o texto", o título e a questão aparecem no quadro, já à vista', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await p.click('#bAula');
    assert.strictEqual(await p.getAttribute('#segModelo [data-modelo="texto"]', 'aria-pressed'), 'true', 'o modelo padrão é só o texto');
    await p.keyboard.press('Escape');
    await inserir(p, TITULO, QUESTAO);
    const aula = await aulaSalva(p);
    assert.strictEqual(aula.cenas[0].titulo, TITULO);
    assert.deepStrictEqual(aula.cenas[0].passos.map(s => [s.tipo, s.texto]), [['item', QUESTAO]]);
    assert.match(await status(p), /passo 1\/1/);
    assert.strictEqual(await p.isVisible('#pAula'), false, 'o painel fecha ao mostrar no quadro');
    assert.strictEqual(await p.inputValue('#inTitulo'), '', 'os campos ficam limpos para a próxima questão');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('com "Contagem e resposta nos comentários", a cena ganha a dinamite e o estouro mostra o aviso', async () => {
  const app = await abrir(srv.url, { largura: 600, altura: 1100 });
  try {
    const p = app.pagina;
    await inserir(p, TITULO, QUESTAO, 'contagem');
    const c = (await aulaSalva(p)).cenas[0];
    assert.strictEqual(c.titulo, TITULO);
    assert.strictEqual(c.cor_titulo, 'azul');
    assert.deepStrictEqual(c.passos.map(s => s.tipo), ['item', 'dinamite']);
    assert.deepStrictEqual([c.passos[1].texto, c.passos[1].cor, c.passos[1].segundos], ['Resposta nos comentários 👇', 'coral', 8]);
    assert.match(await status(p), /1\/2$/, 'a questão aparece e o pavio espera o avanço');
    // a escolha do modelo fica guardada ao reabrir
    await p.reload(); await p.waitForTimeout(600);
    await p.click('#bAula');
    assert.strictEqual(await p.getAttribute('#segModelo [data-modelo="contagem"]', 'aria-pressed'), 'true');
    assert.strictEqual(await p.getAttribute('#segModelo [data-modelo="texto"]', 'aria-pressed'), 'false');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('sem título, a primeira linha vira o título; e o JSON colado na questão continua carregando', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await inserir(p, '', 'VUNESP · 2017\nO veto é sempre motivado?', 'texto');
    const a = await aulaSalva(p);
    assert.strictEqual(a.cenas[0].titulo, 'VUNESP · 2017');
    assert.strictEqual(a.cenas[0].passos[0].texto, 'O veto é sempre motivado?');
    await inserir(p, '', JSON.stringify({ meta: { titulo: 'Do JSON' }, cenas: [{ titulo: 'Cena do JSON', passos: [] }] }));
    assert.strictEqual((await aulaSalva(p)).meta.titulo, 'Do JSON');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
