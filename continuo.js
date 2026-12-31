// Vídeo contínuo (#90): o desenho da passagem de uma cena para outra, quando a câmera sai da tela
// inteira para o canto e volta. A tela (#cCont) e a gravação chamam a mesma função, para o movimento
// sair igual nos dois.
//
// Cada ponta da passagem diz o modo ('tela', 'cartao' ou 'quadro'), onde fica a câmera (cam, com o
// raio do canto, e recorte, o trecho do vídeo usado), onde fica o cartão e a imagem pronta da cena:
// o quadro inteiro no modo 'quadro', ou só o cartão no modo 'cartao'. As medidas são do vídeo.
window.Continuo = (() => {
  'use strict';
  const CAMERAS = ['tela', 'cartao', 'quadro'];
  const limita = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const suave = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const entre = (a, b, t) => a + (b - a) * t;
  const retangulo = (a, b, t) => ({ x: entre(a.x, b.x, t), y: entre(a.y, b.y, t), w: entre(a.w, b.w, t), h: entre(a.h, b.h, t) });
  function canto(c, r, raio){ c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, Math.max(0, Math.min(raio, r.w / 2, r.h / 2))); }

  function compor(c, { de, para, u, video, espelho, borda, claro, largura, altura }){
    const e = suave(limita(u));
    c.save(); c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, largura, altura);
    const camera = (r, recorte, raio) => {
      if (!video || !recorte) return;
      c.save();
      if (raio > 0){ canto(c, r, raio); c.clip(); }
      if (espelho){ c.translate(r.x * 2 + r.w, 0); c.scale(-1, 1); }
      c.drawImage(video, recorte.x, recorte.y, recorte.w, recorte.h, r.x, r.y, r.w, r.h);
      c.restore();
    };
    // O quadro inteiro fica atrás da câmera e aparece enquanto ela encolhe.
    const quadros = [de, para].filter(p => p.modo === 'quadro');
    if (quadros.length === 2){
      c.drawImage(de.img, 0, 0, largura, altura);
      c.globalAlpha = e; c.drawImage(para.img, 0, 0, largura, altura); c.globalAlpha = 1;
    } else if (quadros.length === 1){
      c.globalAlpha = limita(2 * (para.modo === 'quadro' ? e : 1 - e));
      c.drawImage(quadros[0].img, 0, 0, largura, altura); c.globalAlpha = 1;
    }
    const r = retangulo(de.cam, para.cam, e), raio = entre(de.raio, para.raio, e);
    camera(r, de.recorte && para.recorte && retangulo(de.recorte, para.recorte, e), raio);
    if (raio > 40){ c.globalAlpha = limita(raio / (r.w / 2)); c.lineWidth = 6; c.strokeStyle = borda; canto(c, r, raio); c.stroke(); c.globalAlpha = 1; }
    // O cartão vai por cima da câmera. Para o quadro, ele encolhe e sobe; na volta é o contrário.
    const k = retangulo(de.cartao, para.cartao, e);
    const cartao = (img, a) => {
      if (a <= .003) return;
      const h = k.w * img.height / img.width;
      c.save(); c.globalAlpha = a; c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 24; c.shadowOffsetY = 6;
      c.drawImage(img, k.x, k.y, k.w, h); c.restore();
    };
    const doCartao = de.modo === 'cartao' ? de : para.modo === 'cartao' ? para : null;
    if (doCartao && quadros.length === 1){
      // t vai de 0 (cartão) a 1 (quadro). O texto do quadro aparece por dentro do cartão antes de o
      // cartão sumir, para nunca haver um instante com os dois apagados. 'lighten' (no fundo escuro) e
      // 'darken' (no claro) deixam a letra em força total.
      const t = para.modo === 'quadro' ? e : 1 - e;
      cartao(doCartao.img, 1 - suave(limita((t - .55) / .4)));
      const w = limita((t - .45) / .1);
      if (w > 0){
        c.save(); canto(c, { x: k.x, y: k.y, w: k.w, h: k.w * doCartao.img.height / doCartao.img.width }, 24); c.clip();
        c.globalCompositeOperation = claro ? 'darken' : 'lighten'; c.globalAlpha = w;
        c.drawImage(quadros[0].img, 0, 0, largura, altura); c.restore();
      }
    } else {
      if (de.modo === 'cartao') cartao(de.img, 1);
      if (para.modo === 'cartao') cartao(para.img, de.modo === 'cartao' ? e : 1);
    }
    c.restore();
  }

  return { CAMERAS, DUR: 800, compor };
})();
