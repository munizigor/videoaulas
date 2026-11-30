// Critérios do #33: colar texto comum (uma questão, por exemplo) e ver no quadro, sem montar JSON.
// A primeira linha vira o título e o resto aparece inteiro, num passo só, já à vista.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const QUESTAO = `Questão 1 — Cebraspe | MPE-SC | Promotor de Justiça | 2023
O texto constitucional permite expressamente o anonimato em algumas circunstâncias, em decorrência da inviolabilidade do direito à intimidade.`;
const LONGA = `Questão 2 — Cebraspe | TJ-DF | Analista Judiciário | 2024
A Constituição Federal assegura a todos o acesso à informação e resguarda o sigilo da fonte, quando necessário ao exercício profissional,
de modo que o jornalista não pode ser obrigado a revelar quem lhe forneceu a notícia, ainda que a informação divulgada atinja a honra de terceiros,
cabendo ao ofendido, se for o caso, o direito de resposta proporcional ao agravo, além da indenização por dano material, moral ou à imagem,
sem prejuízo da responsabilização penal de quem tiver abusado da liberdade de expressão.`;

// Guarda cada aviso que aparece, para conferir depois que nenhum foi de "não cabe".
const AVISOS = `window.__avisos = []; document.addEventListener('DOMContentLoaded', () => {
  const t = document.querySelector('#toast');
  new MutationObserver(() => { if (t.textContent) window.__avisos.push(t.textContent); }).observe(t, { subtree: true, childList: true, characterData: true });
});`;

const aulaSalva = pagina => pagina.evaluate(() => JSON.parse(localStorage.getItem('quadro-aulas:v2')).lesson);
const status = pagina => pagina.evaluate(() => document.querySelector('#status').textContent);

// Desde o #37 a janela do JSON abre pelo painel "Aula" do topo, em "Avançado".
const abrirJanelaJson = async pagina => { await pagina.click('#bAula'); await pagina.click('[data-act="export"]'); };
// Abre a janela, troca o conteúdo pelo texto e aplica, como o professor faz.
async function colarNaJanela(pagina, texto){
  await abrirJanelaJson(pagina);
  await pagina.fill('#taJson', texto);
  await pagina.click('[data-act="jsonApply"]');
}
// Ctrl+V de verdade, com o texto na área de transferência e o foco no quadro.
async function colarNoQuadro(pagina, texto){
  await pagina.evaluate(t => navigator.clipboard.writeText(t), texto);
  await pagina.keyboard.press('Control+V');
}
const abrirComColar = () => abrir(srv.url, { antes: AVISOS, preparar: p => p.context().grantPermissions(['clipboard-read', 'clipboard-write', 'camera', 'microphone']) });

test('texto colado na janela vira título e um passo, já à vista', async () => {
  const app = await abrirComColar();
  try {
    await colarNaJanela(app.pagina, QUESTAO);
    const aula = await aulaSalva(app.pagina);
    assert.strictEqual(aula.cenas.length, 1);
    assert.strictEqual(aula.cenas[0].titulo, 'Questão 1 — Cebraspe | MPE-SC | Promotor de Justiça | 2023');
    assert.strictEqual(aula.meta.titulo, aula.cenas[0].titulo);
    assert.deepStrictEqual(aula.cenas[0].passos.map(p => [p.tipo, p.texto]), [['item', 'O texto constitucional permite expressamente o anonimato em algumas circunstâncias, em decorrência da inviolabilidade do direito à intimidade.']]);
    assert.strictEqual(await app.pagina.evaluate(() => !!document.querySelector('.modal.on')), false, 'a janela deveria fechar');
    assert.match(await status(app.pagina), /passo 1\/1/, 'o texto deveria aparecer sem precisar avançar');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('o texto longo cabe nos dois formatos, nos dois temas e no cartão', async () => {
  const app = await abrirComColar();
  try {
    await colarNaJanela(app.pagina, LONGA);
    for (const tecla of ['t', 'a', 't', 'd', 't', 'd', 'a']){ await app.pagina.keyboard.press(tecla); await app.pagina.waitForTimeout(300); }
    const avisos = await app.pagina.evaluate(() => window.__avisos);
    assert.ok(avisos.some(a => /tela cheia/.test(a)), `o modo cartão deveria ter sido ligado: ${avisos.join(' | ')}`);
    assert.ok(!avisos.some(a => /demais|não cabe/.test(a)), `o texto deveria caber em todos os modos: ${avisos.join(' | ')}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('texto de uma linha vira só o título, sem passo vazio', async () => {
  const app = await abrirComColar();
  try {
    await colarNaJanela(app.pagina, '\n  Questão 1  \n\n');
    const aula = await aulaSalva(app.pagina);
    assert.strictEqual(aula.cenas[0].titulo, 'Questão 1');
    assert.deepStrictEqual(aula.cenas[0].passos, []);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('Ctrl+V no quadro carrega o texto; dentro da janela só cola na caixa', async () => {
  const app = await abrirComColar();
  try {
    await colarNoQuadro(app.pagina, QUESTAO);
    await app.pagina.waitForFunction(() => JSON.parse(localStorage.getItem('quadro-aulas:v2')).lesson.cenas[0].id === 'texto');
    assert.match(await status(app.pagina), /passo 1\/1/);

    await abrirJanelaJson(app.pagina);
    const antes = await aulaSalva(app.pagina);
    await app.pagina.fill('#taJson', '');
    await app.pagina.focus('#taJson');
    await colarNoQuadro(app.pagina, LONGA);
    await app.pagina.waitForTimeout(300);
    assert.strictEqual(await app.pagina.inputValue('#taJson'), LONGA, 'o texto deveria entrar na caixa');
    assert.deepStrictEqual(await aulaSalva(app.pagina), antes, 'colar na janela não pode trocar a aula');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('JSON válido carrega como antes e JSON quebrado mostra o erro', async () => {
  const app = await abrirComColar();
  try {
    const json = { meta: { titulo: 'Aula JSON' }, cenas: [{ titulo: 'Cena A', passos: [{ tipo: 'item', texto: 'um' }, { tipo: 'item', texto: 'dois' }] }] };
    await colarNaJanela(app.pagina, JSON.stringify(json));
    let aula = await aulaSalva(app.pagina);
    assert.strictEqual(aula.meta.titulo, 'Aula JSON');
    assert.strictEqual(aula.cenas[0].passos.length, 2);
    assert.match(await status(app.pagina), /passo 0\/2/, 'aula em JSON continua começando do primeiro passo');

    await colarNaJanela(app.pagina, '{ "meta": quebrado');
    assert.match(await app.pagina.textContent('#toast'), /^JSON inválido/);
    assert.strictEqual(await app.pagina.evaluate(() => document.querySelector('#toast').classList.contains('erro')), true);
    aula = await aulaSalva(app.pagina);
    assert.strictEqual(aula.meta.titulo, 'Aula JSON', 'a aula anterior deveria continuar');
    assert.strictEqual(await app.pagina.evaluate(() => !!document.querySelector('#mJson.on')), true, 'a janela fica aberta para corrigir');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('a aula de texto fica salva ao reabrir e aparece como JSON na janela', async () => {
  const app = await abrirComColar();
  try {
    await colarNaJanela(app.pagina, QUESTAO);
    await app.pagina.reload();
    await app.pagina.waitForFunction(() => document.querySelector('#status').textContent.length > 0);
    await abrirJanelaJson(app.pagina);
    const json = JSON.parse(await app.pagina.inputValue('#taJson'));
    assert.strictEqual(json.cenas[0].titulo, 'Questão 1 — Cebraspe | MPE-SC | Promotor de Justiça | 2023');
    assert.match(json.cenas[0].passos[0].texto, /^O texto constitucional/);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
