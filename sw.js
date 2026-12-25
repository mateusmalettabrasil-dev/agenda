// Guarda o app no celular e escreve os lembretes. VERSAO e ARQUIVOS são preenchidos por ferramentas/publicar.py.
const VERSAO = 'agenda-3e700f3d91';
const ARQUIVOS = ['./', 'index.html', 'manifest.webmanifest', 'assets/icones/aviso-96.png', 'assets/icones/icone-192.png', 'assets/icones/icone-512.png', 'assets/icones/icone.svg', 'css/app.css', 'js/api.js', 'js/app.js', 'js/assunto.js', 'js/ceu.js', 'js/config.js', 'js/dados.js', 'js/desenhos.js', 'js/frase.js', 'js/icones.js', 'js/movimento.js', 'js/push.js', 'js/voz.js'];
const SERVIDOR = 'https://n8n.srv1730351.hstgr.cloud/webhook/agenda';

const guardar = async () => (await caches.open(VERSAO)).addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' })));
self.addEventListener('install', (ev) => ev.waitUntil(guardar().then(() => self.skipWaiting())));
// Ducky e Treino moram no mesmo endereço: só mexe no que é da agenda, e nunca no acesso guardado
self.addEventListener('activate', (ev) => ev.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('agenda-') && k !== VERSAO && k !== 'agenda-acesso') await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (ev) => {
  const r = ev.request, daqui = r.url.startsWith(self.registration.scope), letra = r.url.startsWith('https://fonts.');
  if (r.method !== 'GET' || !(daqui || letra)) return;
  ev.respondWith((async () => {
    const c = await caches.open(VERSAO), pronto = await c.match(r.mode === 'navigate' ? './' : r, { ignoreSearch: daqui });
    if (pronto) return pronto;
    const novo = await fetch(r); if (novo.ok && letra) c.put(r, novo.clone()); return novo;
  })());
});

// o aviso chega sem conteúdo: o texto é buscado aqui, para o compromisso não passar pelo serviço de push
self.addEventListener('push', (ev) => ev.waitUntil((async () => {
  let avisos = [];
  try {
    const token = await (await (await caches.open('agenda-acesso')).match('token')).text();
    const r = await fetch(SERVIDOR, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ acao: 'avisos', token }), signal: AbortSignal.timeout(8000) });
    avisos = (await r.json()).avisos || [];
  } catch {}
  const jaVistos = (await self.registration.getNotifications()).map((n) => n.tag), novos = avisos.filter((a) => !jaVistos.includes(a.ini + a.titulo));
  if (!novos.length && !avisos.length) return self.registration.showNotification('Você tem um compromisso', { body: 'Abra a agenda para ver.', icon: 'assets/icones/icone-192.png', badge: 'assets/icones/aviso-96.png', tag: 'agenda' });
  for (const a of novos.length ? novos : avisos.slice(-1)) await self.registration.showNotification(a.titulo, { body: `${a.ini.slice(11, 16)}${a.familia ? ', com a família' : ''}${a.local ? `\n${a.local}` : ''}`, icon: 'assets/icones/icone-192.png', badge: 'assets/icones/aviso-96.png', tag: a.ini + a.titulo, data: { dia: a.ini.slice(0, 10) } });
})()));
self.addEventListener('notificationclick', (ev) => { ev.notification.close(); ev.waitUntil((async () => {
  const alvo = new URL('./' + (ev.notification.data?.dia ? '#dia=' + ev.notification.data.dia : ''), self.registration.scope).href;
  for (const c of await self.clients.matchAll({ type: 'window' })) if (c.url.startsWith(self.registration.scope)) { await c.focus(); return c.navigate(alvo); }
  return self.clients.openWindow(alvo);
})()); });
