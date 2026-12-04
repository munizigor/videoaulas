// Critérios do #69 (redesenho da interface): a questão separada da aparência, a caneta e o Mais com nome
// e estado à vista, a área livre fora do quadro com a câmera desligada, a prévia depois de gravar e os
// avisos fora do quadro. Tudo pelo toque e pelo teclado, nos dois tamanhos da revisão de usabilidade.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir, caixasMp4, duracaoMvhd } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

const CELULAR = { largura: 412, altura: 915 }, COMPUTADOR = { largura: 1440, altura: 900 };
const TELAS = [['celular', CELULAR], ['computador', COMPUTADOR]];

const caixa = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, d: r.right, b: r.bottom, w: r.width, h: r.height }; }, sel);
const naTela = async (p, sel) => { const r = await caixa(p, sel), v = p.viewportSize(); return !!r && r.w > 0 && r.h > 0 && r.x >= -0.5 && r.y >= -0.5 && r.d <= v.width + 0.5 && r.b <= v.height + 0.5; };
const cruza = (a, b) => a.x < b.d - 0.5 && a.d > b.x + 0.5 && a.y < b.b - 0.5 && a.b > b.y + 0.5;
// Quanto de tinta há num canvas do palco, numa fração dele (0 a 1): soma do alfa.
// O quadro é pintado no próximo quadro de animação: a leitura espera dois deles, para não medir a tela anterior.
const tinta = (p, id, [x0, y0, x1, y1] = [0, 0, 1, 1]) => p.evaluate(async ({ id, x0, y0, x1, y1 }) => {
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const c = document.querySelector(id), W = c.width, H = c.height;
  const d = c.getContext('2d').getImageData(Math.round(x0 * W), Math.round(y0 * H), Math.round((x1 - x0) * W), Math.round((y1 - y0) * H)).data;
  let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 40 ? 1 : 0; return n;
}, { id, x0, y0, x1, y1 });
async function riscar(p){
  const b = await p.locator('#cDraw').boundingBox();
  await p.mouse.move(b.x + b.width * .3, b.y + b.height * .45); await p.mouse.down();
  await p.mouse.move(b.x + b.width * .6, b.y + b.height * .55, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(250);
}
async function gravarAtePrevia(p, segundos){
  await p.keyboard.press('g');
  await p.waitForFunction(() => document.body.classList.contains('gravando'), null, { timeout: 15000 });
  await p.waitForTimeout(segundos * 1000);
  await p.keyboard.press('g');
  await p.waitForSelector('#mPrev.on', { timeout: 30000 });
}

for (const [nome, tela] of TELAS){
  test(`no ${nome}, a Aparência mostra os quatro temas pelo nome e a cor de destaque, fora do balão da questão`, async () => {
    const app = await abrir(srv.url, tela);
    try {
      const p = app.pagina;
      await p.click('#bTheme');
      const nomes = await p.$$eval('#gTemas button', bs => bs.map(b => b.textContent.trim()));
      assert.deepStrictEqual(nomes, ['Quadro-negro', 'Quadro-branco', 'Folha de prova', 'Placa de alerta']);
      for (let i = 1; i <= 4; i++) assert.ok(await naTela(p, `#gTemas button:nth-child(${i})`), `o tema ${i} deveria estar à vista`);
      for (const cor of ['#f59e0b', '#2563eb', '#16a34a', '#e11d48']) assert.ok(await naTela(p, `#pApar [data-act="destaque"][data-cor="${cor}"]`), `a cor ${cor} fica junto do tema`);
      assert.ok(await naTela(p, '#pApar'), 'o balão da aparência cabe na tela');
      await p.click('#gTemas [data-tema="placa-de-alerta"]');
      assert.strictEqual(await p.textContent('#nomeTema'), 'Placa de alerta');
      assert.strictEqual(await p.getAttribute('#gTemas [data-tema="placa-de-alerta"]', 'aria-pressed'), 'true');
      assert.strictEqual(await p.isVisible('#pApar'), true, 'o balão continua aberto para comparar os temas');
      await p.keyboard.press('Escape');
      await p.click('#bAula');
      assert.strictEqual(await p.$$eval('#pAula [data-act="destaque"], #pAula [data-tema], #pAula #ckCabecalho', e => e.length), 0, 'a aparência não mora mais no balão da questão');
      assert.deepStrictEqual(app.erros, []);
    } finally { await app.fechar(); }
  });
}

test('no celular, o balão da questão cabe na tela, com "Mostrar no quadro" sempre à vista', async () => {
  for (const tela of [CELULAR, { largura: 360, altura: 640 }]){
    const app = await abrir(srv.url, tela);
    try {
      const p = app.pagina;
      await p.click('#bAula');
      assert.ok(await naTela(p, '#pAula'), `o balão deveria caber em ${tela.largura}x${tela.altura}: ${JSON.stringify(await caixa(p, '#pAula'))}`);
      assert.ok(await naTela(p, '#bTextoAplicar'), `"Mostrar no quadro" deveria estar à vista em ${tela.largura}x${tela.altura}`);
      const pe = await caixa(p, '#bTextoAplicar'), balao = await caixa(p, '#pAula');
      assert.ok(pe.w >= balao.w * .8, 'o botão principal ocupa a largura do balão');
      // a questão continua entrando por aqui
      await p.fill('#inTitulo', 'CEBRASPE · 2015'); await p.fill('#taTexto', 'A frase é uma proposição.');
      await p.click('#bTextoAplicar');
      assert.strictEqual(await p.textContent('#nomeAula'), 'CEBRASPE · 2015');
      assert.deepStrictEqual(app.erros, []);
    } finally { await app.fechar(); }
  }
});

for (const [nome, tela] of TELAS){
  test(`no ${nome}, cada ferramenta da caneta mostra o nome`, async () => {
    const app = await abrir(srv.url, tela);
    try {
      const p = app.pagina;
      const esperado = { '#bEraser': 'Borracha', '#bLaser': 'Apontar', '#bCarimbo': 'Carimbo', '#trilho [data-act="undo"]': 'Desfazer', '#bLimpar': 'Limpar' };
      if (nome === 'celular'){ esperado['#bCorAtual'] = 'Cor'; esperado['#gEsp .sz[aria-pressed="true"]'] = 'Traço'; }
      for (const [sel, texto] of Object.entries(esperado)){
        assert.strictEqual((await p.textContent(`${sel} .nm`)).trim(), texto);
        assert.ok(await naTela(p, `${sel} .nm`), `o nome "${texto}" deveria estar à vista`);
        const r = await caixa(p, `${sel} .nm`), b = await caixa(p, sel);
        assert.ok(r.x >= b.x - 0.5 && r.d <= b.d + 0.5, `o nome "${texto}" deveria caber no botão: ${JSON.stringify(r)} em ${JSON.stringify(b)}`);
      }
      if (nome === 'computador') for (const t of ['Cor', 'Traço']) assert.ok(await p.locator('#trilho .cap', { hasText: t }).isVisible(), `a legenda "${t}" aparece na coluna`);
      assert.deepStrictEqual(app.erros, []);
    } finally { await app.fechar(); }
  });

  test(`no ${nome}, Limpar pede um segundo toque e Desfazer traz os rabiscos de volta`, async () => {
    const app = await abrir(srv.url, tela);
    try {
      const p = app.pagina;
      await riscar(p);
      const antes = await tinta(p, '#cDraw'); assert.ok(antes > 50, `o risco deveria estar no quadro: ${antes}`);
      await p.click('#bLimpar');
      assert.strictEqual((await p.textContent('#nmLimpar')).trim(), 'Apagar?');
      assert.strictEqual(await p.evaluate(() => document.querySelector('#bLimpar').classList.contains('confirma')), true);
      await p.waitForTimeout(250);
      assert.ok(await tinta(p, '#cDraw') > 50, 'um toque só não apaga');
      await p.waitForTimeout(3800); // sem o segundo toque, o botão volta ao normal
      assert.strictEqual((await p.textContent('#nmLimpar')).trim(), 'Limpar');
      assert.ok(await tinta(p, '#cDraw') > 50, 'sem o segundo toque, os rabiscos ficam');
      await p.click('#bLimpar'); await p.click('#bLimpar'); await p.waitForTimeout(250);
      assert.strictEqual(await tinta(p, '#cDraw'), 0, 'o segundo toque apaga tudo');
      await p.click('#trilho [data-act="undo"]'); await p.waitForTimeout(250);
      assert.ok(await tinta(p, '#cDraw') > 50, 'Desfazer traz os rabiscos de volta');
      assert.deepStrictEqual(app.erros, []);
    } finally { await app.fechar(); }
  });

  test(`no ${nome}, o Mais separa as ações das chaves, e cada chave diz se está ligada`, async () => {
    const app = await abrir(srv.url, tela);
    try {
      const p = app.pagina;
      await p.click('#bMais');
      const estado = sel => p.evaluate(s => getComputedStyle(document.querySelector(s + ' em'), '::after').content.replace(/"/g, ''), sel);
      for (const sel of ['#gAcoes [data-act="reset"]', '#gAcoes [data-act="resumo"]', '#gAcoes [data-act="rec"]', '#gChaves #bMute', '#gChaves #bSpot']) assert.ok(await naTela(p, sel), `${sel} deveria estar à vista`);
      // os sons e o holofote começam ligados; a palavra acompanha o estado a cada toque
      assert.strictEqual(await estado('#bMute'), 'Ligado'); assert.strictEqual(await estado('#bSpot'), 'Ligado');
      assert.ok(await naTela(p, '#bSpot em'), 'a palavra do estado fica à vista');
      await p.click('#bSpot');
      assert.strictEqual(await p.getAttribute('#bSpot', 'aria-pressed'), 'false');
      assert.strictEqual(await estado('#bSpot'), 'Desligado');
      assert.ok(await naTela(p, '#bSpot'), 'a chave continua à vista depois do toque');
      await p.click('#bSpot');
      assert.strictEqual(await estado('#bSpot'), 'Ligado');
      await p.click('#bMute');
      assert.strictEqual(await estado('#bMute'), 'Desligado');
      if (nome === 'celular') for (const sel of ['#gAcoes #bMesa', '#gAcoes #bFull']) assert.ok(await naTela(p, sel), `${sel} mora nas ações do Mais no celular`);
      assert.deepStrictEqual(app.erros, []);
    } finally { await app.fechar(); }
  });

  test(`no ${nome}, os avisos não cobrem o quadro`, async () => {
    const app = await abrir(srv.url, tela);
    try {
      const p = app.pagina;
      for (const formato of ['16:9', '9:16']){
        await p.click(`#segFormato [data-f="${formato}"]`); await p.waitForTimeout(700);
        await p.click('#bLimpar'); // sem rabiscos, só avisa
        await p.waitForFunction(() => { const t = document.querySelector('#toast'); return t.classList.contains('on') && /não tem rabiscos/.test(t.textContent); }, null, { timeout: 3000 });
        const aviso = await caixa(p, '#toast'), quadro = await caixa(p, '#stage');
        assert.ok(aviso.w > 100 && await naTela(p, '#toast'), `o aviso deveria estar à vista no ${formato}: ${JSON.stringify(aviso)}`);
        assert.ok(!cruza(aviso, quadro), `no ${formato}, o aviso ${JSON.stringify(aviso)} não pode cobrir o quadro ${JSON.stringify(quadro)}`);
        await p.waitForTimeout(2800);
      }
      assert.deepStrictEqual(app.erros, []);
    } finally { await app.fechar(); }
  });
}

test('a caixa da área livre só aparece enquanto o balão da câmera está aberto', async () => {
  const app = await abrir(srv.url, COMPUTADOR);
  try {
    const p = app.pagina, CANTO = [.72, .7, .97, .97];
    await p.waitForTimeout(600);
    assert.strictEqual(await tinta(p, '#cMain', CANTO), 0, 'com a câmera desligada, o canto do quadro fica vazio');
    await p.click('#bCam'); await p.waitForTimeout(300);
    assert.ok(await tinta(p, '#cMain', CANTO) > 200, 'com o balão da câmera aberto, a guia mostra onde a câmera vai ficar');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    assert.strictEqual(await tinta(p, '#cMain', CANTO), 0, 'fechado o balão, a guia sai');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('ao parar, a prévia abre sem baixar nada; Salvar baixa o MP4 com a duração certa', async () => {
  const app = await abrir(srv.url, CELULAR);
  try {
    const p = app.pagina; let baixados = 0; p.on('download', () => baixados++);
    await gravarAtePrevia(p, 3);
    await p.waitForFunction(() => { const v = document.querySelector('#vPrev'); return v.readyState >= 1 && v.duration > 0; }, null, { timeout: 10000 });
    const dur = await p.evaluate(() => document.querySelector('#vPrev').duration);
    assert.ok(dur >= 2.5 && dur <= 4.5, `a prévia toca o vídeo gravado: ${dur} s`);
    await p.waitForTimeout(800);
    assert.strictEqual(baixados, 0, 'nada é baixado antes de o professor tocar em Salvar');
    for (const sel of ['#vPrev', '#bPrevSalvar', '#bPrevDeNovo', '#bPrevFechar']) assert.ok(await naTela(p, sel), `${sel} deveria estar à vista na prévia`);
    assert.match(await p.textContent('#prevInfo'), /3 segundos, formato 16:9, .* MB\. O vídeo ainda não foi salvo\./);
    assert.strictEqual(await p.evaluate(() => !!document.querySelector('#stage #mPrev')), false, 'a prévia fica fora do palco');
    // sem salvar, Esc e o toque fora não fecham
    await p.keyboard.press('Escape'); await p.mouse.click(5, 5);
    assert.strictEqual(await p.isVisible('#mPrev'), true, 'a prévia não fecha com o vídeo sem salvar');
    const baixou = p.waitForEvent('download', { timeout: 30000 });
    await p.click('#bPrevSalvar');
    const d = await baixou, bytes = require('node:fs').readFileSync(await d.path());
    assert.match(d.suggestedFilename(), /\.mp4$/);
    assert.ok(!caixasMp4(bytes).map(c => c.t).includes('moof'), 'o vídeo salvo passou pelo Mp4Fix');
    const mv = duracaoMvhd(bytes); assert.ok(mv >= 2.5 && mv <= 4.5, `duração no mvhd: ${mv} s`);
    await p.waitForFunction(() => /Vídeo salvo/.test(document.querySelector('#prevInfo').textContent));
    assert.strictEqual((await p.textContent('#bPrevFechar')).trim(), 'Fechar');
    await p.keyboard.press('Escape');
    assert.strictEqual(await p.isVisible('#mPrev'), false, 'salvo, Esc fecha a prévia');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('na prévia, Gravar de novo e Descartar pedem um segundo toque enquanto o vídeo não foi salvo', async () => {
  const app = await abrir(srv.url, COMPUTADOR);
  try {
    const p = app.pagina; let baixados = 0; p.on('download', () => baixados++);
    await gravarAtePrevia(p, 2);
    await p.click('#bPrevDeNovo');
    assert.match(await p.textContent('#bPrevDeNovo'), /Descartar este e gravar de novo\?/);
    assert.strictEqual(await p.isVisible('#mPrev'), true, 'um toque só não descarta');
    await p.click('#bPrevDeNovo');
    assert.strictEqual(await p.isVisible('#mPrev'), false);
    await p.waitForFunction(() => document.body.classList.contains('gravando'), null, { timeout: 15000 });
    await p.waitForTimeout(1500); await p.keyboard.press('g');
    await p.waitForSelector('#mPrev.on', { timeout: 30000 });
    assert.strictEqual((await p.textContent('#bPrevDeNovo')).trim(), 'Gravar de novo', 'a prévia nova começa do zero');
    await p.click('#bPrevFechar');
    assert.match(await p.textContent('#bPrevFechar'), /Toque de novo para descartar/);
    assert.strictEqual(await p.isVisible('#mPrev'), true);
    await p.click('#bPrevFechar');
    assert.strictEqual(await p.isVisible('#mPrev'), false, 'o segundo toque descarta');
    assert.strictEqual(await p.evaluate(() => document.querySelector('#vPrev').hasAttribute('src')), false, 'o vídeo descartado sai da memória');
    assert.strictEqual(baixados, 0, 'descartar e gravar de novo não baixam nada');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

for (const [nome, tela] of TELAS){
  test(`no ${nome}, a primeira tela é o quadro vazio com o convite para inserir a questão`, async () => {
    const app = await abrir(srv.url, { ...tela, primeiraTela: true });
    try {
      const p = app.pagina;
      await p.waitForTimeout(500);
      assert.match(await p.textContent('#convite h1'), /Comece pela questão/);
      assert.strictEqual(await p.textContent('#nomeAula'), 'Nenhuma questão ainda');
      const quadro = await caixa(p, '#cBg');
      for (const sel of ['#convite h1', '#convite [data-act="conviteQuestao"]', '#convite [data-act="conviteModelo"]']){
        const r = await caixa(p, sel);
        assert.ok(await naTela(p, sel) && r.x >= quadro.x && r.d <= quadro.d + 0.5 && r.y >= quadro.y && r.b <= quadro.b + 0.5, `${sel} deveria caber no quadro: ${JSON.stringify(r)} em ${JSON.stringify(quadro)}`);
      }
      // o convite é HTML por cima; o quadro está vazio de verdade, então o vídeo também sairia vazio
      assert.strictEqual(await p.evaluate(() => document.querySelector('#convite').tagName), 'DIV');
      assert.strictEqual(await tinta(p, '#cMain'), 0, 'o quadro da primeira tela não tem nada desenhado');
      // sem inserir nada, reabrir continua no convite
      await p.reload(); await p.waitForTimeout(600);
      assert.strictEqual(await p.isVisible('#convite'), true, 'sem aula inserida, o convite continua ao reabrir');
      // o botão principal abre o balão da questão, pronto para digitar
      await p.click('#convite [data-act="conviteQuestao"]');
      await p.waitForSelector('#pAula.on');
      assert.strictEqual(await p.evaluate(() => document.activeElement.id), 'inTitulo');
      await p.fill('#inTitulo', 'FGV · 2024'); await p.fill('#taTexto', 'Todo número par é divisível por dois.');
      await p.click('#bTextoAplicar');
      assert.strictEqual(await p.isVisible('#convite'), false, 'com a questão no quadro, o convite sai');
      let escrito = 0; for (let i = 0; i < 40 && (escrito = await tinta(p, '#cMain')) <= 500; i++) await p.waitForTimeout(100); // o giz escreve aos poucos
      assert.ok(escrito > 500, `a questão aparece no quadro: ${escrito}`);
      await p.reload(); await p.waitForTimeout(600);
      assert.strictEqual(await p.isVisible('#convite'), false, 'quem já tem uma aula guardada abre nela');
      assert.strictEqual(await p.textContent('#nomeAula'), 'FGV · 2024');
      assert.deepStrictEqual(app.erros, []);
    } finally { await app.fechar(); }
  });

  test(`no ${nome}, a ajuda começa pelo passo a passo, e os atalhos vêm depois`, async () => {
    const app = await abrir(srv.url, tela);
    try {
      const p = app.pagina;
      await p.click('[data-act="help"]');
      assert.strictEqual((await p.textContent('#mHelp h2')).trim(), 'Como gravar uma questão');
      const passos = await p.$$eval('#mHelp .passos li b', bs => bs.map(b => b.textContent));
      assert.deepStrictEqual(passos, ['Insira a questão', 'Escolha o formato e a aparência', 'Ligue a câmera', 'Grave e avance', 'Confira e salve']);
      assert.ok(await naTela(p, '#mHelp .passos li:first-child'), 'o primeiro passo fica à vista ao abrir');
      const ordem = await p.evaluate(() => !!(document.querySelector('#mHelp .passos').compareDocumentPosition(document.querySelector('#dAtalhos')) & Node.DOCUMENT_POSITION_FOLLOWING));
      assert.ok(ordem, 'os atalhos de teclado vêm depois do passo a passo');
      assert.ok((await caixa(p, '#dAtalhos')).y > (await caixa(p, '#mHelp .passos li:last-child')).y, 'os atalhos ficam abaixo do último passo');
      assert.strictEqual(await p.evaluate(() => document.querySelector('#dAtalhos').open), nome === 'computador', 'os atalhos abrem à vista no computador e recolhidos no celular');
      assert.match(await p.textContent('#dAtalhos'), /Começa ou termina a gravação/);
      assert.deepStrictEqual(app.erros, []);
    } finally { await app.fechar(); }
  });
}

test('na primeira tela, "Ver a aula modelo" põe a aula modelo no quadro', async () => {
  const app = await abrir(srv.url, { ...COMPUTADOR, primeiraTela: true });
  try {
    const p = app.pagina;
    await p.click('#convite [data-act="conviteModelo"]');
    assert.strictEqual(await p.isVisible('#convite'), false);
    assert.match(await p.textContent('#status'), /Cena 1\/5/);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});

test('na primeira tela, o botão de avançar não anuncia nada, e com a aula no quadro ele volta a dizer o próximo toque', async () => {
  const app = await abrir(srv.url, { ...COMPUTADOR, primeiraTela: true });
  try {
    const p = app.pagina;
    assert.strictEqual(await p.textContent('#rotAvancar'), '', 'com o quadro vazio não há próximo passo a anunciar');
    await p.click('#convite [data-act="conviteModelo"]');
    assert.strictEqual(await p.textContent('#rotAvancar'), 'Próximo passo');
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
