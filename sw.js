/* ==========================================================================
   Volna — Service Worker
   Convierte el sitio estático en un sitio con API: toda petición a
   /api/v1/... se atiende aquí, con respuestas JSON reales (visibles en
   la pestaña Red del navegador). El resto se sirve de la red.
   ========================================================================== */
importScripts('./js/store.js?v=1');

const API_MARK = '/api/v1/';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (!url.pathname.includes(API_MARK)) return;
  if (url.origin !== self.location.origin) return;
  event.respondWith(serveApi(event.request, url));
});

async function serveApi(request, url) {
  let body = null;
  if (request.method === 'POST' || request.method === 'PUT' || request.method === 'PATCH') {
    body = await request.json().catch(() => ({}));
  }

  await new Promise(r => setTimeout(r, 90)); // latencia simulada

  try {
    const result = await self.VolnaStore.handle(request.method, url.pathname + url.search, body);
    const headers = {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Volna-Engine': 'service-worker'
    };
    if (result.status === 204 || result.data === null) {
      return new Response(null, { status: result.status === 204 ? 204 : result.status, headers });
    }
    headers['X-Volna-Status'] = String(result.status);
    return new Response(JSON.stringify(result.data), { status: result.status, headers });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Error interno de la demo', detail: String(error) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }
}
