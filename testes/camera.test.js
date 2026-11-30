// #17: no celular só uma câmera fica aberta por vez. O aparelho simulado aqui tem duas câmeras
// e recusa abrir uma enquanto a outra estiver aberta, como o Android.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

function celularComDuasCameras(){
  const md = navigator.mediaDevices, abertas = [];
  window.__falhar = null; // id de câmera que se recusa a abrir
  window.__vivas = () => abertas.filter(t => t.readyState === 'live').map(t => t.__id).join(',') || null;
  md.enumerateDevices = async () => [{ kind: 'videoinput', deviceId: 'frente', label: 'frente' }, { kind: 'videoinput', deviceId: 'tras', label: 'tras' }];
  md.getUserMedia = async c => {
    const id = (c.video && c.video.deviceId && c.video.deviceId.exact) || 'frente';
    if (abertas.some(t => t.readyState === 'live') || id === window.__falhar) throw new DOMException('Could not start video source', 'NotReadableError');
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 480; const x = cv.getContext('2d');
    setInterval(() => { x.fillStyle = id === 'tras' ? '#c00' : '#0c0'; x.fillRect(0, 0, 640, 480); }, 50);
    const st = cv.captureStream(15), t = st.getVideoTracks()[0], orig = t.getSettings.bind(t);
    t.getSettings = () => ({ ...orig(), deviceId: id }); t.__id = id; abertas.push(t);
    return st;
  };
}

// câmeras abertas no aparelho simulado, separadas por vírgula
const camAtiva = p => p.evaluate(() => window.__vivas());
const avisoDeErro = p => p.evaluate(() => { const t = document.querySelector('#toast'); return t.classList.contains('on') && t.classList.contains('erro') ? t.textContent : ''; });

test('trocar de câmera fecha a atual antes de abrir a outra', async () => {
  const app = await abrir(srv.url, { antes: celularComDuasCameras });
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(800);
    assert.strictEqual(await camAtiva(p), 'frente');
    await p.click('#bCam'); // trocar de câmera fica no balão da câmera (#36)
    await p.click('#bTrocar'); await p.waitForTimeout(800);
    assert.strictEqual(await avisoDeErro(p), '', 'a troca não deveria dar erro');
    assert.strictEqual(await camAtiva(p), 'tras');
    await p.click('#bTrocar'); await p.waitForTimeout(800);
    assert.strictEqual(await camAtiva(p), 'frente', 'a troca de volta também deveria funcionar');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('se a outra câmera não abrir, a anterior volta e o professor é avisado', async () => {
  const app = await abrir(srv.url, { antes: celularComDuasCameras });
  try {
    const p = app.pagina;
    await p.keyboard.press('w'); await p.waitForTimeout(800);
    await p.evaluate(() => { window.__falhar = 'tras'; });
    await p.click('#bCam');
    await p.click('#bTrocar'); await p.waitForTimeout(800);
    assert.match(await avisoDeErro(p), /câmera/i, 'deveria avisar que não conseguiu trocar');
    assert.strictEqual(await camAtiva(p), 'frente', 'a câmera anterior deveria voltar');
    assert.strictEqual(await p.getAttribute('#bCam', 'aria-pressed'), 'true');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
