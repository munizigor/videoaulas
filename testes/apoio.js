// Apoio da bateria: serve a pasta do app, abre o Chromium com câmera e microfone simulados
// e lê as caixas de um MP4 para conferir o cabeçalho sem depender do ffprobe.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp' };

function servir(){
  const srv = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
    const arq = path.join(RAIZ, rel);
    if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()){ res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream' });
    fs.createReadStream(arq).pipe(res);
  });
  return new Promise(ok => srv.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${srv.address().port}/index.html`, fechar: () => new Promise(r => srv.close(r)) })));
}

// Abre o app num navegador novo, com armazenamento limpo. Guarda os erros de JavaScript e os
// console.error; falha ao baixar recurso externo (fontes, CDN) não conta, porque depende da rede,
// e nem o aviso "INFO:" que o MediaPipe (recorte de fundo) escreve pelo console.error ao carregar.
const NAO_E_ERRO = [/Failed to load resource/, /^INFO: /];
async function abrir(url, { largura = 1000, altura = 1100, antes = null, preparar = null, toque = false, primeiraTela = false } = {}){
  const navegador = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const contexto = await navegador.newContext({ viewport: { width: largura, height: altura }, permissions: ['camera', 'microphone'], acceptDownloads: true, hasTouch: toque }); // toque: aparelho de toque, sem teclado
  const pagina = await contexto.newPage();
  const erros = [];
  pagina.on('pageerror', e => erros.push(e.message));
  pagina.on('console', m => { if (m.type() === 'error' && !NAO_E_ERRO.some(r => r.test(m.text()))) erros.push(m.text()); });
  // sem o service worker, para cada teste ver o index.html do disco
  await pagina.route('**/sw.js', r => r.fulfill({ status: 404, body: '' }));
  // o three.js (efeitos 3D) vem do node_modules, e não da CDN, para a bateria não depender da rede
  await contexto.route(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/build\/([\w.]+\.js)$/, r => {
    const arq = r.request().url().match(/build\/([\w.]+\.js)$/)[1];
    r.fulfill({ path: path.join(RAIZ, 'node_modules', 'three', 'build', arq), headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'text/javascript' } });
  });
  // o MediaPipe (recorte de fundo e estabilizador) não é baixado; o teste que precisa dele põe a sua rota por cima
  await contexto.route(/cdn\.jsdelivr\.net\/npm\/@mediapipe|storage\.googleapis\.com\/mediapipe-models/, r => r.abort());
  if (antes) await pagina.addInitScript(antes); // roda antes do app, para simular o aparelho
  if (preparar) await preparar(pagina); // rotas e escutas que precisam valer desde o primeiro pedido
  await pagina.goto(url);
  await pagina.waitForFunction(() => document.querySelector('#status') && document.querySelector('#status').textContent.length > 0);
  // Desde o #69 o quadro abre vazio, com o convite. A bateria parte da aula modelo, como o professor que
  // toca em "Ver a aula modelo"; o teste da primeira tela pede primeiraTela para ficar no convite.
  if (!primeiraTela){ const b = pagina.locator('#convite [data-act="conviteModelo"]'); if (await b.isVisible()) await b.click(); }
  return { navegador, pagina, erros, fechar: () => navegador.close() };
}

// Grava pelo teclado (G inicia, G para), salva pela prévia (#69: o vídeo só é baixado quando o professor
// toca em Salvar) e devolve os bytes do vídeo. Fecha a prévia no fim, a menos que o teste peça para manter.
// A gravação parte do início da cena (#68); aoComecar avança os passos já com ela rodando. O terceiro
// argumento é a função aoComecar ou um objeto { aoComecar, manterPrevia }.
async function gravar(pagina, segundos, opcoes = null){
  const { aoComecar = null, manterPrevia = false } = typeof opcoes === 'function' ? { aoComecar: opcoes } : opcoes || {};
  await pagina.keyboard.press('g');
  await pagina.waitForFunction(() => document.body.classList.contains('gravando'), null, { timeout: 15000 });
  if (aoComecar) await aoComecar();
  await pagina.waitForTimeout(segundos * 1000);
  await pagina.keyboard.press('g');
  return salvarDaPrevia(pagina, { manterPrevia });
}
async function salvarDaPrevia(pagina, { manterPrevia = false } = {}){
  await pagina.waitForSelector('#mPrev.on', { timeout: 30000 });
  const baixou = pagina.waitForEvent('download', { timeout: 30000 });
  await pagina.click('#bPrevSalvar');
  const d = await baixou;
  const video = { nome: d.suggestedFilename(), bytes: fs.readFileSync(await d.path()) };
  if (!manterPrevia){ await pagina.click('#bPrevFechar'); await pagina.waitForSelector('#mPrev.on', { state: 'detached', timeout: 5000 }).catch(() => {}); }
  return video;
}

// Cor média de um retângulo da tela (coordenadas da página), lida de uma captura de tela.
// Serve para conferir o que o professor vê, que pode diferir do que a gravação compõe.
async function corDaTela(pagina, x, y, w, h){
  const png = await pagina.screenshot({ clip: { x, y, width: w, height: h } });
  return pagina.evaluate(async b64 => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data, m = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += d[i + k];
    return m.map(v => Math.round(v / (d.length / 4)));
  }, png.toString('base64'));
}

// Caixas de topo de um MP4 e a duração do mvhd, em segundos.
function caixasMp4(buf){
  const out = [];
  for (let o = 0; o + 8 <= buf.length;){
    let s = buf.readUInt32BE(o), hl = 8; const t = buf.toString('latin1', o + 4, o + 8);
    if (s === 1){ s = Number(buf.readBigUInt64BE(o + 8)); hl = 16; } else if (s === 0) s = buf.length - o;
    if (s < hl || o + s > buf.length) throw new Error(`caixa inválida ${t} em ${o}`);
    out.push({ t, o, s, hl }); o += s;
  }
  return out;
}
function duracaoMvhd(buf){
  const moov = caixasMp4(buf).find(c => c.t === 'moov'); if (!moov) return null;
  const sub = caixasMp4(buf.subarray(moov.o + moov.hl, moov.o + moov.s)).find(c => c.t === 'mvhd'); if (!sub) return null;
  const p = moov.o + moov.hl + sub.o + sub.hl, v = buf[p];
  const escala = buf.readUInt32BE(p + (v === 1 ? 20 : 12)), dur = v === 1 ? Number(buf.readBigUInt64BE(p + 24)) : buf.readUInt32BE(p + 16);
  return dur / escala;
}

// Aula em .zip (#74): os testes montam o zip e as imagens na hora, sem arquivo binário no repositório.
const zlib = require('node:zlib');
// PNG de uma cor só, w x h, montado à mão (assinatura, IHDR, IDAT e IEND).
// ruido varia um pouco cada pixel em volta da cor, para o PNG não comprimir e ficar grande.
function pngSolido(w, h, [r, g, b], { ruido = 0 } = {}){
  const bloco = (tipo, dados) => { const t = Buffer.from(tipo, 'latin1'), len = Buffer.alloc(4), crc = Buffer.alloc(4);
    len.writeUInt32BE(dados.length); crc.writeUInt32BE(zlib.crc32(Buffer.concat([t, dados])) >>> 0); return Buffer.concat([len, t, dados, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const linha = Buffer.alloc(1 + w * 3); for (let x = 0; x < w; x++){ linha[1 + x * 3] = r; linha[2 + x * 3] = g; linha[3 + x * 3] = b; }
  const varia = v => Math.max(0, Math.min(255, v + Math.round((Math.random() - .5) * ruido)));
  const cru = Buffer.concat(Array.from({ length: h }, () => { if (!ruido) return linha; const l = Buffer.from(linha); for (let i = 1; i < l.length; i++) l[i] = varia(l[i]); return l; }));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), bloco('IHDR', ihdr), bloco('IDAT', zlib.deflateSync(cru)), bloco('IEND', Buffer.alloc(0))]);
}
// Zip com os arquivos dados ({ nome: Buffer ou texto }), comprimidos (deflate). tamanhoFalso declara
// no índice um tamanho descompactado menor que o real, como um zip feito para estourar a memória.
// localFora aponta, no índice, para um lugar depois do fim do arquivo, como um zip corrompido.
function fazerZip(arquivos, { tamanhoFalso = null, localFora = false } = {}){
  const locais = [], centrais = []; let off = 0;
  for (const [nome, conteudo] of Object.entries(arquivos)){
    const dados = Buffer.isBuffer(conteudo) ? conteudo : Buffer.from(String(conteudo)), comp = zlib.deflateRawSync(dados), n = Buffer.from(nome);
    const crc = zlib.crc32(dados) >>> 0, tam = tamanhoFalso ?? dados.length;
    const loc = Buffer.alloc(30); loc.writeUInt32LE(0x04034b50, 0); loc.writeUInt16LE(20, 4); loc.writeUInt16LE(8, 8);
    loc.writeUInt32LE(crc, 14); loc.writeUInt32LE(comp.length, 18); loc.writeUInt32LE(tam, 22); loc.writeUInt16LE(n.length, 26);
    const cen = Buffer.alloc(46); cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(8, 10);
    cen.writeUInt32LE(crc, 16); cen.writeUInt32LE(comp.length, 20); cen.writeUInt32LE(tam, 24); cen.writeUInt16LE(n.length, 28); cen.writeUInt32LE(localFora ? 0x7fff0000 : off, 42);
    locais.push(loc, n, comp); centrais.push(cen, n); off += 30 + n.length + comp.length;
  }
  const cd = Buffer.concat(centrais), fim = Buffer.alloc(22); fim.writeUInt32LE(0x06054b50, 0);
  fim.writeUInt16LE(centrais.length / 2, 8); fim.writeUInt16LE(centrais.length / 2, 10); fim.writeUInt32LE(cd.length, 12); fim.writeUInt32LE(off, 16);
  return Buffer.concat([...locais, cd, fim]);
}
// Abre um arquivo no quadro pelo botão de aula, como o professor.
// O Playwright não passa buffer acima de 50 MB; o arquivo grande vai por um arquivo temporário.
async function abrirArquivo(pagina, nome, buffer){
  if (buffer.length <= 40 * 1048576) return pagina.setInputFiles('#file', { name: nome, mimeType: nome.endsWith('.zip') ? 'application/zip' : 'application/json', buffer });
  const pasta = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'quadro-')), arq = path.join(pasta, nome);
  fs.writeFileSync(arq, buffer);
  try { await pagina.setInputFiles('#file', arq); } finally { fs.rmSync(pasta, { recursive: true, force: true }); }
}
// Quantos pixels do canvas do quadro têm a cor magenta das imagens de teste.
async function pixelsMagenta(pagina){
  return pagina.evaluate(() => { const c = document.querySelector('#cMain'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 70 && d[i + 2] > 200) n++; return n; });
}

module.exports = { servir, abrir, gravar, salvarDaPrevia, corDaTela, caixasMp4, duracaoMvhd, pngSolido, fazerZip, abrirArquivo, pixelsMagenta };
