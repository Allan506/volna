/* ==========================================================================
   Volna — cliente de la API
   Llama a /api/v1/... con fetch normal. Si el Service Worker todavía no
   controla la página (o el navegador no lo soporta), ejecuta el mismo
   backend en el hilo principal para que la app nunca se quede en blanco.
   ========================================================================== */

const BASE = new URL('api/v1/', document.baseURI).href;
let engine = navigator.serviceWorker && navigator.serviceWorker.controller ? 'service-worker' : 'local';

if (navigator.serviceWorker) {
  navigator.serviceWorker.addEventListener('controllerchange', () => { engine = 'service-worker'; });
}

export function currentEngine() {
  return engine;
}

async function request(method, path, body) {
  if (engine === 'local' && window.VolnaStore) {
    const result = await window.VolnaStore.handle(method, BASE + path, body || null);
    await new Promise(r => setTimeout(r, 40));
    return { status: result.status, data: result.data, engine: 'local' };
  }

  const res = await fetch(BASE + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });

  let data = null;
  if (res.status !== 204) {
    data = await res.json().catch(() => null);
  }
  if (!res.ok) {
    const error = new Error((data && data.error) || `Error ${res.status}`);
    error.status = res.status;
    throw error;
  }
  return { status: res.status, data, engine: res.headers.get('X-Volna-Engine') || 'service-worker' };
}

export const api = {
  /* sesión y usuarios */
  me: () => request('GET', 'me'),
  users: q => request('GET', 'users' + (q ? `?q=${encodeURIComponent(q)}` : '')),
  user: id => request('GET', `users/${id}`),
  userFriends: id => request('GET', `users/${id}/friends`),
  userPosts: id => request('GET', `users/${id}/posts`),
  addFriend: id => request('POST', `users/${id}/friendship`),
  removeFriend: id => request('DELETE', `users/${id}/friendship`),

  /* feed y publicaciones */
  feed: (opts = {}) => {
    const params = new URLSearchParams();
    if (opts.offset) params.set('offset', opts.offset);
    if (opts.count) params.set('count', opts.count);
    if (opts.groupId) params.set('groupId', opts.groupId);
    const qs = params.toString();
    return request('GET', 'feed' + (qs ? `?${qs}` : ''));
  },
  createPost: (text, groupId) => request('POST', 'posts', { text, groupId: groupId || null }),
  deletePost: id => request('DELETE', `posts/${id}`),
  like: id => request('POST', `posts/${id}/like`),
  unlike: id => request('DELETE', `posts/${id}/like`),
  comments: id => request('GET', `posts/${id}/comments`),
  addComment: (id, text) => request('POST', `posts/${id}/comments`, { text }),

  /* mensajería */
  chats: () => request('GET', 'chats'),
  chat: id => request('GET', `chats/${id}`),
  sendMessage: (id, text) => request('POST', `chats/${id}/messages`, { text }),

  /* comunidades */
  groups: q => request('GET', 'groups' + (q ? `?q=${encodeURIComponent(q)}` : '')),
  group: id => request('GET', `groups/${id}`),
  join: id => request('POST', `groups/${id}/membership`),
  leave: id => request('DELETE', `groups/${id}/membership`),

  /* notificaciones, fotos, búsqueda */
  notifications: () => request('GET', 'notifications'),
  markNotificationsRead: () => request('POST', 'notifications/read'),
  photos: ownerId => request('GET', 'photos' + (ownerId ? `?ownerId=${ownerId}` : '')),
  search: q => request('GET', `search?q=${encodeURIComponent(q)}`),

  /* demo */
  reset: () => request('POST', 'reset')
};
