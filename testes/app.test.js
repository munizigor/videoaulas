// Critério do #13: o app abre sem erro nos dois formatos e nos dois temas.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

test('abre sem erro em 16:9 e 9:16, no quadro-negro e no quadro-branco', async () => {
  const app = await abrir(srv.url);
  try {
    const vistos = new Set();
    for (const tecla of ['t', 'a', 't', 'a']){
      const estado = await app.pagina.evaluate(() => `${document.querySelector('#segFormato [aria-pressed="true"]').textContent} ${document.querySelector('#bTheme').textContent}`);
      vistos.add(estado);
      await app.pagina.keyboard.press('ArrowRight'); // anda um passo para desenhar conteúdo
      await app.pagina.waitForTimeout(400);
      await app.pagina.keyboard.press(tecla);
      await app.pagina.waitForTimeout(400);
    }
    assert.strictEqual(vistos.size, 4, `combinações vistas: ${[...vistos].join(', ')}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
