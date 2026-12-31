// Critérios do #89: no balão da câmera dá para trocar o retângulo por um círculo no canto inferior
// esquerdo, na tela e na gravação; a escolha fica no aparelho e o texto não passa por cima.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir, gravar } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const LONGA = { meta: { titulo: 'Círculo' }, cenas: [{ titulo: 'Uma cena cheia', passos:
  Array.from({ length: 12 }, (_, i) => ({ tipo: 'item', texto: `Item ${i + 1}: a proposição composta só é falsa quando o antecedente é verdadeiro e o consequente é falso.` })) }] };
async function carregar(p){
  await p.click('#bAula'); await p.click('#pAula [data-act="export"]');
  await p.fill('#taJson', JSON.stringify(LONGA)); await p.click('[data-act="jsonApply"]');
  for (let i = 0; i < 12; i++) await p.keyboard.press('ArrowRight');
  await p.waitForTimeout(1500);
}
async function formato(p, f){ await p.click('#bCam'); await p.click(`#segForma [data-forma="${f}"]`); await p.keyboard.press('Escape'); await p.waitForTimeout(600); }
// Onde a câmera está desenhada: a caixa dos pixels pintados, em frações do quadro, e se o canto
// e o meio dessa caixa estão pintados.
const camera = p => p.evaluate(() => {
  const c = document.querySelector('#cCam'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 200){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const a = (x, y) => d[(Math.round(y) * c.width + Math.round(x)) * 4 + 3] > 200, w = x1 - x0, h = y1 - y0;
  return { esq: x0 / c.width, dir: x1 / c.width, base: y1 / c.height, razao: w / h, canto: a(x0 + w * .04, y0 + h * .04), meio: a(x0 + w / 2, y0 + h / 2) };
});
// Pixels de texto do quadro dentro do círculo da câmera.
const textoNoCirculo = p => p.evaluate(() => {
  const cam = document.querySelector('#cCam'), main = document.querySelector('#cMain');
  const m = cam.getContext('2d').getImageData(0, 0, cam.width, cam.height).data, t = main.getContext('2d').getImageData(0, 0, main.width, main.height).data;
  let n = 0; for (let i = 3; i < m.length; i += 4) if (m[i] > 200 && t[i] > 80) n++; return n;
});

for (const f of ['9:16', '16:9']){
  test(`no ${f}, o círculo fica embaixo à esquerda, sem texto por baixo`, async () => {
    const app = await abrir(srv.url);
    try {
      const p = app.pagina;
      await p.click(`#segF [data-f="${f}"]`).catch(() => p.click(`[data-act="formato"][data-f="${f}"]`));
      await carregar(p);
      await p.keyboard.press('w'); await p.waitForTimeout(1500);
      const antes = await camera(p);
      assert.ok(antes.dir > .9 && antes.canto, `o padrão é o retângulo à direita: ${JSON.stringify(antes)}`);
      await formato(p, 'circ');
      const c = await camera(p);
      assert.ok(c.esq < .1 && c.dir < .6 && c.base > .85, `o círculo deveria estar embaixo à esquerda: ${JSON.stringify(c)}`);
      assert.ok(Math.abs(c.razao - 1) < .03 && c.meio && !c.canto, `deveria ser um círculo: ${JSON.stringify(c)}`);
      assert.strictEqual(await textoNoCirculo(p), 0, 'o texto passou por baixo da câmera');
      assert.deepStrictEqual(app.erros, []);
    } finally { await app.fechar(); }
  });
}

test('o círculo sai na gravação, e a escolha fica guardada', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(1500);
    await formato(p, 'circ');
    const c = await camera(p);
    const { bytes } = await gravar(p, 2);
    // o meio do círculo no vídeo tem a imagem da câmera simulada, bem mais clara que o quadro-negro
    const claro = await p.evaluate(async ({ b64, c }) => {
      const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
      await new Promise((ok, erro) => { v.onloadeddata = ok; v.onerror = () => erro(new Error('vídeo não abriu')); });
      v.currentTime = 1; await new Promise(ok => { v.onseeked = ok; });
      const k = document.createElement('canvas'); k.width = v.videoWidth; k.height = v.videoHeight;
      const x = k.getContext('2d'); x.drawImage(v, 0, 0);
      const d = x.getImageData(Math.round(k.width * (c.esq + c.dir) / 2) - 20, Math.round(k.height * c.base - (c.dir - c.esq) * k.width / 2) - 20, 40, 40).data;
      let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i + 1]; return s / (d.length / 4);
    }, { b64: Buffer.from(bytes).toString('base64'), c });
    assert.ok(claro > 90, `a câmera não apareceu no círculo do vídeo (verde ${claro})`);
    await p.reload(); await p.waitForFunction(() => document.querySelector('#status').textContent.length > 0);
    assert.strictEqual(await p.locator('#segForma [data-forma="circ"]').getAttribute('aria-pressed'), 'true');
  } finally { await app.fechar(); }
});
