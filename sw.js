/* Nuestro espacio V4.3. Solo se conserva una página pública de error offline. */
'use strict';
const VERSION = '4.3.0';
const BASE = new URL(self.registration.scope);
const PREFIX = 'nuestro-espacio-pwa:' + BASE.pathname + ':';
const CACHE = PREFIX + VERSION;
const OFFLINE = new URL('offline.html', BASE).href;
const NAVIGATIONS = new Set(['', 'index.html', 'lecturas/quijote.html'].map(p => new URL(p, BASE).pathname));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const response = await fetch(OFFLINE, {cache: 'reload', credentials: 'omit', redirect: 'error'});
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) throw new Error('No se pudo preparar la página offline');
    const cache = await caches.open(CACHE);
    await cache.put(OFFLINE, response);
  })());
  // No skipWaiting: la actualización espera el cierre de los clientes anteriores.
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  // Nunca interceptar API, autenticación, CDN, escrituras ni recursos de terceros.
  if (req.method !== 'GET' || req.mode !== 'navigate' || url.origin !== BASE.origin || !NAVIGATIONS.has(url.pathname)) return;
  // La navegación siempre se pide a la red; ni HTML de acceso ni datos se guardan.
  event.respondWith((async () => {
    try { return await fetch(req, {cache: 'no-store'}); }
    catch (_) {
      const cache = await caches.open(CACHE);
      const fallback = await cache.match(OFFLINE);
      return fallback || new Response('Sin conexión. Vuelve a abrir Nuestro espacio cuando tengas internet.', {status: 503, headers: {'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
    }
  })());
});

// Solo avisos genéricos emitidos por la aplicación; nunca abrir URL del mensaje.
self.addEventListener('notificationclick', event => {
 if(event.notification.data?.source!=='ne42')return;
 event.notification.close();
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(const client of windows){const u=new URL(client.url);if(u.origin===BASE.origin&&NAVIGATIONS.has(u.pathname)){await client.focus();return;}}
  await self.clients.openWindow(new URL('index.html#recordatorios',BASE).href);
 })());
});
