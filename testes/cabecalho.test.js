// Pedido de 04/12/2026: o cabeçalho com a disciplina e a página ("Lógica Tem Lógica · 1/6") sai do
// quadro por padrão e volta só com a opção marcada no balão Aula; e o quadro do cartão fica maior.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const AULA = { meta: { titulo: 'Cabeçalho', disciplina: 'Lógica Tem Lógica' },
  cenas: [{ titulo: 'Questão 1 de 2', passos: [] }, { titulo: 'Questão 2 de 2', passos: [] }] };
async function carregar(p){
  await p.click('#bAula'); await p.click('#pAula [data-act="export"]');
  await p.fill('#taJson', JSON.stringify(AULA)); await p.click('[data-act="jsonApply"]'); await p.waitForTimeout(200);
}
// Fração de pixels claros (giz) na faixa do topo, à direita, onde o cabeçalho é escrito no 16:9.
async function cabecalho(p){
  await p.waitForTimeout(300);
  const st = await p.locator('#stage').boundingBox();
  const png = await p.screenshot({ clip: { x: st.x + st.width * .6, y: st.y + st.height * .03, width: st.width * .35, height: st.height * .05 } });
  return p.evaluate(async b64 => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 330) n++;
    return n / (d.length / 4);
  }, png.toString('base64'));
}
const temCabecalho = f => f > .01;

test('a disciplina e a página só aparecem no topo com a opção marcada, e a escolha fica guardada', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await carregar(p);
    const sem = await cabecalho(p);
    assert.ok(!temCabecalho(sem), `por padrão o topo do quadro fica sem a disciplina e a página: ${sem}`);
    await p.click('#bTheme'); await p.check('#ckCabecalho'); await p.keyboard.press('Escape');
    const com = await cabecalho(p);
    assert.ok(temCabecalho(com), `com a opção marcada, o cabeçalho aparece: ${com}`);
    await p.reload(); await p.waitForTimeout(800);
    assert.strictEqual(await p.isChecked('#ckCabecalho'), true, 'a opção deveria continuar marcada');
    assert.ok(temCabecalho(await cabecalho(p)), 'depois de recarregar, o cabeçalho continua');
    await p.click('#bTheme'); await p.uncheck('#ckCabecalho'); await p.keyboard.press('Escape');
    assert.ok(!temCabecalho(await cabecalho(p)), 'desmarcada, o cabeçalho sai');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('no 9:16 com a câmera em tela cheia, o cartão ocupa ao menos 30% da altura do vídeo', async () => {
  const app = await abrir(srv.url, { largura: 600, altura: 1100 });
  try {
    const p = app.pagina;
    await carregar(p);
    await p.keyboard.press('w'); await p.waitForTimeout(1500); await p.keyboard.press('d'); await p.waitForTimeout(1200);
    const st = await p.locator('#stage').boundingBox(), k = await p.locator('#cBg').boundingBox();
    assert.ok(k.height / st.height >= .3, `altura do cartão: ${k.height / st.height}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
