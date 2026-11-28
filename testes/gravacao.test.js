// Critério do #11, cobrado pelo #13: o MP4 gravado sai com a duração certa no cabeçalho, sem
// fragmentos e com o índice antes dos dados. Sem isso, a galeria do celular, o Instagram e o
// WhatsApp mostram só 3 ou 4 segundos.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { servir, abrir, gravar, caixasMp4, duracaoMvhd } = require('./apoio');

let srv; before(async () => { srv = await servir(); }); after(() => srv.fechar());

test('a gravação sai como MP4 comum, com a duração real no mvhd', async () => {
  const app = await abrir(srv.url);
  try {
    const { nome, bytes } = await gravar(app.pagina, 3);
    assert.match(nome, /\.mp4$/);
    const tipos = caixasMp4(bytes).map(c => c.t);
    assert.ok(!tipos.includes('moof'), `não pode haver moof; caixas: ${tipos.join(' ')}`);
    assert.ok(tipos.indexOf('moov') >= 0 && tipos.indexOf('moov') < tipos.indexOf('mdat'), `moov antes do mdat; caixas: ${tipos.join(' ')}`);
    const dur = duracaoMvhd(bytes);
    assert.ok(dur >= 2.5 && dur <= 4.5, `duração no mvhd: ${dur} s`);
    assert.deepStrictEqual(app.erros, []);
  } finally { await app.fechar(); }
});
