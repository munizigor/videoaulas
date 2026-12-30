// Service worker do Quadro de Aulas: permite instalar como app e abrir sem internet.
// A página (index.html) vem sempre da rede quando há conexão, para as atualizações chegarem
// na hora; o cache só é usado quando a rede falha.
const VERSAO = 'quadro-v5';
const CASCA = ['./', './index.html', './continuo.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './arte/dinamite.webp', './arte/corda.webp'];
// Arquivos externos que não mudam (fontes e o modelo de recorte de fundo): cache primeiro.
const EXTERNOS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net', 'storage.googleapis.com'];

// O three.js desenha a contagem e o estouro (#55). Ele entra no cache já na instalação, para a contagem
// em 3D funcionar sem rede depois da primeira abertura com internet. Se falhar, a instalação segue
// e o app usa o desenho 2D. A versão precisa ser a mesma do THREE_URL do index.html (um teste confere).
const TRES = ['https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js', 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.core.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(CASCA).then(() => c.addAll(TRES).catch(() => {}))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const guarda = (req, res) => { if (res && (res.ok || res.type === 'opaque')) { const copia = res.clone(); caches.open(VERSAO).then(c => c.put(req, copia)); } return res; };

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin){
    if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html') || url.pathname.endsWith('.js')){
      // rede primeiro, sem o cache HTTP do navegador (o GitHub Pages manda guardar por 10 minutos,
      // o que atrasava as atualizações); com 'no-cache' o navegador sempre confere com o servidor.
      e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => guarda(req, r)).catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : r))));
    } else {
      // cache, atualizando por trás
      e.respondWith(caches.match(req).then(emCache => { const rede = fetch(req).then(r => guarda(req, r)).catch(() => emCache); return emCache || rede; }));
    }
    return;
  }
  if (EXTERNOS.includes(url.hostname)){
    e.respondWith(caches.match(req).then(emCache => emCache || fetch(req).then(r => guarda(req, r))));
  }
});
