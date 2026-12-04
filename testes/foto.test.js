// Critérios do #72: uma foto do aparelho também pode tomar o lugar da câmera. A foto de teste é 16:9,
// amarela no terço do meio e azul nas laterais; a câmera simulada do Chromium é verde. A foto preenche
// o lugar da câmera cortada pelas bordas, sem espelhar, na tela e no vídeo; a gravação usa o microfone
// e só para quando o professor manda; um arquivo que não abre mantém o que estava.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { servir, abrir, corDaTela, duracaoMvhd, salvarDaPrevia } = require('./apoio');

const FOTO = path.join(__dirname, 'arquivos', 'foto-16x9.png');
const QUEBRADA = path.join(__dirname, 'arquivos', 'quebrada.png');
let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const amarelo = c => c[0] > 200 && c[1] > 160 && c[2] < 90;
const verde = c => c[1] > 90 && c[1] > c[0] + 40 && c[1] > c[2] + 40;

async function escolher(p, arquivo){
  if (!(await p.locator('#bVideo').isVisible())) await p.click('#bCam');
  const seletor = p.waitForEvent('filechooser');
  await p.click('#bVideo');
  await (await seletor).setFiles(arquivo);
  await p.waitForTimeout(1200);
}

test('a foto toma o lugar da câmera nos dois modos, cortada pelas bordas e sem espelhar', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    if (!(await p.locator('#bVideo').isVisible())) await p.click('#bCam');
    assert.strictEqual(await p.locator('#bVideo').textContent(), 'Usar foto ou vídeo do aparelho');
    assert.match(await p.getAttribute('#inVideo', 'accept'), /image\//);
    await p.keyboard.press('Escape');
    await p.keyboard.press('d'); await p.waitForTimeout(800); // câmera em tela cheia, quadro no cartão
    await escolher(p, FOTO);
    assert.strictEqual(await p.locator('#bVideo').textContent(), 'Trocar a foto ou o vídeo');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    const st = await p.locator('#cCam').boundingBox();
    for (const fx of [.04, .5, .9]){
      const c = await corDaTela(p, st.x + st.width * fx, st.y + st.height * .08, 12, 12);
      assert.ok(amarelo(c), `em tela cheia, a ${fx} da largura deveria mostrar o meio da foto: ${c}`);
    }
    await p.click('#bCam'); await p.click('#bCanto'); await p.keyboard.press('Escape'); await p.waitForTimeout(800);
    const s = await p.locator('#cBg').boundingBox();
    const canto = await corDaTela(p, s.x + s.width * .85, s.y + s.height * .85, 10, 10);
    assert.ok(amarelo(canto), `no canto deveria aparecer a foto: ${canto}`);
    // um arquivo que não abre mostra o aviso e mantém a foto
    await escolher(p, QUEBRADA); await p.keyboard.press('Escape');
    assert.ok(await p.evaluate(() => document.querySelector('#toast').classList.contains('erro')), 'deveria avisar que o arquivo não abriu');
    assert.ok(amarelo(await corDaTela(p, s.x + s.width * .85, s.y + s.height * .85, 10, 10)), 'a foto continua');
    // de volta à câmera ao vivo
    await p.click('#bCam'); await p.click('#bCamLiga'); await p.keyboard.press('Escape'); await p.waitForTimeout(1500);
    assert.ok(verde(await corDaTela(p, s.x + s.width * .85, s.y + s.height * .85, 10, 10)), 'a câmera ao vivo deveria voltar');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('gravar sobre a foto: a foto sai no vídeo, a voz do microfone entra e só o professor para a gravação', async () => {
  const app = await abrir(srv.url);
  try {
    const p = app.pagina;
    await p.keyboard.press('d'); await p.waitForTimeout(800);
    await escolher(p, FOTO);
    await p.keyboard.press('Escape');
    await p.keyboard.press('g');
    await p.waitForFunction(() => document.body.classList.contains('gravando'), null, { timeout: 15000 });
    await p.waitForTimeout(5000); // mais que os 4 s do vídeo de teste: a foto não encerra a gravação
    assert.ok(await p.evaluate(() => document.body.classList.contains('gravando')), 'a gravação continua até o professor parar');
    await p.keyboard.press('g');
    const { bytes } = await salvarDaPrevia(p);
    const dur = duracaoMvhd(bytes);
    assert.ok(dur >= 4.3 && dur <= 6.5, `a gravação deveria durar o que o professor gravou (5 s): ${dur} s`);
    const volume = await p.evaluate(async b64 => {
      const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const buf = await new OfflineAudioContext(1, 48000, 48000).decodeAudioData(u.buffer), d = buf.getChannelData(0);
      let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i]; return Math.sqrt(s / d.length);
    }, Buffer.from(bytes).toString('base64'));
    assert.ok(volume > .005, `o microfone deveria entrar na gravação (volume ${volume.toFixed(4)})`);
    const meio = await p.evaluate(async b64 => {
      const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
      await new Promise(ok => { v.onloadeddata = ok; }); v.currentTime = 2; await new Promise(ok => { v.onseeked = ok; });
      const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const x = c.getContext('2d'); x.drawImage(v, 0, 0);
      return [20, 500, 980].map(x0 => { const d = x.getImageData(x0, 60, 80, 80).data, m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += d[i + k]; return m.map(t => Math.round(t / (d.length / 4))); });
    }, Buffer.from(bytes).toString('base64'));
    for (const c of meio) assert.ok(amarelo(c), `o vídeo gravado deveria mostrar a foto cortada pelas bordas: ${JSON.stringify(meio)}`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
