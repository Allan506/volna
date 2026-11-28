/* ==========================================================================
   Volna — aplicación (router, vistas y eventos)
   ========================================================================== */

import { api, currentEngine } from './api.js';
import {
  icon, esc, fullName, avatar, avatarWithDot, timeAgo, clock,
  fmtNum, plural, lastSeenText, toast, openLightbox, initLightbox,
  emptyState, skeleton
} from './ui.js';

const viewEl = document.getElementById('view');
const railEl = document.getElementById('rail');

const store = {
  me: null,
  users: new Map(),
  groups: new Map(),
  comments: new Map(),   // postId -> comentarios cargados
  counts: {},
  feedOffset: 0,
  feedTotal: 0
};

const themeKey = 'volna:theme';

/* ------------------------------------------------------------- utilidades */

function userFor(id) {
  return store.users.get(id) || { id, first: 'Usuario', last: '#' + id, color: ['#7c8db5', '#4f5f86'], friends: [] };
}

function groupFor(id) {
  return store.groups.get(id) || null;
}

function profileHref(id) {
  return `#/u/${id}`;
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(themeKey, theme);
}

function initTheme() {
  const fromUrl = new URLSearchParams(location.search).get('theme');
  const saved = localStorage.getItem(themeKey);
  const preferred = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  applyTheme(fromUrl === 'dark' || fromUrl === 'light' ? fromUrl : saved || preferred);
  document.getElementById('themeToggle').addEventListener('click', () => {
    applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  });
}

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [pathPart, queryPart] = raw.split('?');
  return {
    segs: pathPart.split('/').filter(Boolean),
    query: new URLSearchParams(queryPart || '')
  };
}

function setActiveNav(key) {
  document.querySelectorAll('.nav__item').forEach(item => {
    item.classList.toggle('is-active', item.dataset.nav === key);
  });
}

function updateBadges() {
  const notif = store.counts.unreadNotifications || 0;
  const msgs = store.counts.unreadMessages || 0;

  const badge = document.getElementById('notifBadge');
  badge.hidden = notif === 0;
  badge.textContent = notif;

  const pill = document.getElementById('msgPill');
  pill.hidden = msgs === 0;
  pill.textContent = msgs;
}

function hydrateIcons() {
  document.querySelectorAll('[data-icon]').forEach(el => {
    el.innerHTML = icon(el.dataset.icon);
  });
}

function renderMeChrome() {
  if (!store.me) return;
  document.getElementById('meAvatar').innerHTML = avatar(store.me, 32);
  document.getElementById('meLink').href = '#/me';
}

/* ---------------------------------------------------------------- cabecera */

function wireChrome() {
  document.getElementById('searchForm').addEventListener('submit', event => {
    event.preventDefault();
    const value = document.getElementById('searchInput').value.trim();
    if (value) location.hash = `#/search?q=${encodeURIComponent(value)}`;
  });

  document.getElementById('demoFlag').querySelector('.demo-flag__close')
    .addEventListener('click', event => event.currentTarget.closest('.demo-flag').remove());

  document.getElementById('resetDemo').addEventListener('click', async () => {
    await api.reset();
    store.comments.clear();
    toast('Datos de demo restaurados');
    await loadMe();
    await route();
  });
}

/* ------------------------------------------------------------------ boot */

async function loadMe() {
  const { data } = await api.me();
  store.me = data.user;
  store.counts = data.counts;
  store.users.set(data.user.id, data.user);
  renderMeChrome();
  updateBadges();
}

async function loadCatalogue() {
  const [usersRes, groupsRes] = await Promise.all([api.users(), api.groups()]);
  usersRes.data.items.forEach(u => store.users.set(u.id, u));
  groupsRes.data.items.forEach(g => store.groups.set(g.id, g));
}

/* --------------------------------------------------------------- rail */

function renderRail() {
  if (!store.me) return;
  const friends = store.me.friends.map(userFor);
  const online = friends.filter(f => f.online).slice(0, 4);
  const suggestions = [...store.users.values()]
    .filter(u => u.id !== store.me.id && !store.me.friends.includes(u.id))
    .slice(0, 3);

  const engineLabel = currentEngine() === 'service-worker' ? 'Service Worker' : 'modo local';

  railEl.innerHTML = `
    <div class="rail__card">
      <p class="rail__title">Mi página</p>
      <div class="rail__item" style="margin-bottom:10px">
        ${avatarWithDot(store.me, 36)}
        <div><span class="name">${esc(fullName(store.me))}</span><span class="sub">${esc(lastSeenText(store.me))}</span></div>
      </div>
      <div class="rail__counter"><span>Amigos</span><b>${fmtNum(store.me.friends.length)}</b></div>
      <div class="rail__counter"><span>Publicaciones</span><b>${fmtNum(store.counts.posts || 0)}</b></div>
      <div class="rail__counter"><span>Fotos</span><b>${fmtNum(store.counts.photos || 0)}</b></div>
      <div class="rail__counter"><span>Comunidades</span><b>${fmtNum(store.counts.groups || 0)}</b></div>
    </div>

    <div class="rail__card">
      <p class="rail__title">Amigos en línea</p>
      <div class="rail__list">
        ${online.length ? online.map(f => `
          <a class="rail__item" href="${profileHref(f.id)}">
            ${avatarWithDot(f, 32)}
            <div><span class="name">${esc(fullName(f))}</span><span class="sub">${esc(f.city)}</span></div>
          </a>`).join('') : '<p class="sub" style="color:var(--muted);font-size:12.5px;margin:0">Nadie conectado ahora mismo.</p>'}
      </div>
      <a class="link-more" style="display:inline-block;margin-top:10px" href="#/friends">Ver todos los amigos</a>
    </div>

    <div class="rail__card">
      <p class="rail__title">Quizá los conozcas</p>
      <div class="rail__list">
        ${suggestions.map(u => `
          <a class="rail__item" href="${profileHref(u.id)}">
            ${avatar(u, 32)}
            <div><span class="name">${esc(fullName(u))}</span><span class="sub">${esc(u.city)}</span></div>
          </a>`).join('') || '<p class="sub" style="color:var(--muted);font-size:12.5px;margin:0">Ya sigues a todo el mundo.</p>'}
      </div>
    </div>

    <div class="rail__card">
      <p class="rail__title">API de la demo</p>
      <span class="chip" title="Origen de las respuestas">${icon('check')} ${esc(engineLabel)}</span>
      <p style="font-size:12px;color:var(--muted);margin:10px 0 0;line-height:1.45">
        Todas las vistas consumen <code>/api/v1</code>. <a href="api.html">Ver documentación</a>.
      </p>
    </div>
  `;
}

/* ------------------------------------------------------------- post HTML */

function postMedia(post) {
  if (!post.media) return '';
  return `<div class="post__media ${post.media.cls}" data-action="zoom" data-cls="${post.media.cls}" data-caption="${esc(post.media.label)}" role="img" aria-label="${esc(post.media.label)}"><span>${esc(post.media.label)}</span></div>`;
}

function commentsHtml(postId, comments) {
  return comments.map(c => {
    const author = userFor(c.authorId);
    return `
      <div class="comment">
        <a href="${profileHref(author.id)}">${avatar(author, 32)}</a>
        <div class="comment__body">
          <a class="comment__author" href="${profileHref(author.id)}">${esc(fullName(author))}</a>
          <div class="comment__text">${esc(c.text)}</div>
          <div class="comment__time">${esc(timeAgo(c.ts))}</div>
        </div>
      </div>`;
  }).join('');
}

function commentFormHtml(postId) {
  return `
    <form class="comment-form" data-comment-form="${postId}">
      ${avatar(store.me, 32)}
      <input type="text" name="text" placeholder="Escribe un comentario…" aria-label="Comentario" maxlength="600" autocomplete="off">
      <button class="btn btn--primary btn--sm" type="submit">Enviar</button>
    </form>`;
}

function postHtml(post) {
  const author = userFor(post.authorId);
  const group = post.groupId ? groupFor(post.groupId) : null;
  const liked = !!post.liked;
  const mine = post.authorId === store.me.id;

  return `
  <article class="post" data-post="${post.id}">
    <div class="post__head">
      <a href="${profileHref(author.id)}" aria-label="${esc(fullName(author))}">${avatarWithDot(author, 48)}</a>
      <div class="post__meta">
        <a class="post__author" href="${profileHref(author.id)}">${esc(fullName(author))}</a>
        <div class="post__sub">
          <span>${esc(timeAgo(post.ts))}</span>
          <span class="dot"></span>
          ${group ? `<a class="post__group" href="#/g/${group.id}">${icon('groups')}${esc(group.name)}</a>` : `<span class="post__group">${icon('earth')}Público</span>`}
        </div>
      </div>
      ${mine ? `<button class="btn--icon post__more" type="button" data-action="delete-post" data-id="${post.id}" title="Eliminar publicación" aria-label="Eliminar publicación">${icon('trash')}</button>` : ''}
    </div>

    <p class="post__text">${esc(post.text)}</p>
    ${postMedia(post)}

    <div class="post__stats">
      <span class="likes-count" data-likes="${post.id}">${post.likeCount ? `${icon('heart')}<b>${fmtNum(post.likeCount)}</b>` : ''}</span>
      <span class="comments-count" data-count="${post.id}">${post.commentCount ? `${icon('comment')}<b>${fmtNum(post.commentCount)}</b>` : ''}</span>
      ${post.reposts ? `<span class="reposts-count">${icon('share')}<b>${fmtNum(post.reposts)}</b></span>` : ''}
    </div>

    <div class="post__actions">
      <button class="action ${liked ? 'is-liked' : ''}" type="button" data-action="like" data-id="${post.id}" aria-pressed="${liked}">
        ${icon('heart')}<span>${liked ? 'Te gusta' : 'Me gusta'}</span>
      </button>
      <button class="action" type="button" data-action="toggle-comments" data-id="${post.id}">
        ${icon('comment')}<span>Comentar</span>
      </button>
      <button class="action" type="button" data-action="share" data-id="${post.id}">
        ${icon('share')}<span>Compartir</span>
      </button>
    </div>

    <div class="comments" data-comments="${post.id}" hidden></div>
  </article>`;
}

function composerHtml(placeholder = '¿Qué estás pensando?', groupId = null) {
  return `
  <form class="composer" data-composer data-group="${groupId || ''}">
    <div class="composer__row">
      ${avatar(store.me, 48)}
      <textarea class="composer__input" name="text" rows="1" placeholder="${esc(placeholder)}" maxlength="2000" aria-label="Texto de la publicación"></textarea>
    </div>
    <div class="composer__bar">
      <span class="composer__tools">${icon('camera')}${icon('image')}${icon('smile')}</span>
      <span class="composer__hint">Los datos son de demo y se guardan en tu navegador.</span>
      <button class="btn btn--primary" type="submit">Publicar</button>
    </div>
  </form>`;
}

/* ------------------------------------------------------------------ feed */

async function renderFeed() {
  setActiveNav('feed');
  const { data } = await api.feed({ count: 20 });
  store.feedOffset = data.items.length;
  store.feedTotal = data.total;

  viewEl.innerHTML = `
    <h1 class="section-title" style="margin-bottom:12px">Noticias</h1>
    <div class="card">${composerHtml()}</div>
    <div class="card" id="feedList">${data.items.map(postHtml).join('')}</div>
    ${store.feedOffset < store.feedTotal
      ? `<button class="btn btn--ghost btn--block" type="button" data-action="more-posts">Mostrar más publicaciones</button>`
      : ''}
  `;
  renderRail();
}

/* --------------------------------------------------------------- perfil */

async function renderProfile(userId, tab = 'wall') {
  const id = userId || store.me.id;
  setActiveNav(id === store.me.id ? 'me' : '');

  const [{ data: profile }, postsRes, friendsRes, photosRes] = await Promise.all([
    api.user(id),
    api.userPosts(id),
    api.userFriends(id),
    api.photos(id)
  ]);

  const user = profile.user;
  store.users.set(user.id, user);
  const isMe = profile.isMe;
  const isFriend = profile.isFriend;
  const friendList = friendsRes.data.items;

  const actions = isMe
    ? `<button class="btn btn--primary" type="button" data-action="demo-edit">Editar perfil</button>
       <a class="btn btn--ghost" href="#/im">Ir a mensajes</a>`
    : `<button class="btn btn--primary" type="button" data-action="message-user" data-id="${user.id}">Escribir mensaje</button>
       <button class="btn btn--ghost" type="button" data-action="toggle-friend" data-id="${user.id}" data-friend="${isFriend}">
         ${isFriend ? icon('check') + 'Es tu amigo' : icon('plus') + 'Añadir a amigos'}
       </button>`;

  const tabHtml = {
    wall: `<div class="card" style="padding:14px 0 0">${
      postsRes.data.items.map(postHtml).join('') || emptyState('Todavía no hay publicaciones en este muro.', 'news')
    }</div>`,
    friends: `<div class="card card--pad">
        <h2 class="section-title" style="font-size:15px">Amigos <span class="count">${fmtNum(friendList.length)}</span></h2>
        <div class="friends-grid">
          ${friendList.map(f => `
            <div class="friend-card">
              <a href="${profileHref(f.id)}">${avatarWithDot(f, 56)}</a>
              <a class="name" href="${profileHref(f.id)}">${esc(fullName(f))}</a>
              <span class="sub">${esc(f.online ? 'en línea' : f.city)}</span>
              <button class="btn btn--ghost btn--sm" type="button" data-action="message-user" data-id="${f.id}">Mensaje</button>
            </div>`).join('') || emptyState('Sin amigos todavía.', 'users')}
        </div>
      </div>`,
    photos: `<div class="card card--pad">
        <h2 class="section-title" style="font-size:15px">Fotos <span class="count">${fmtNum(photosRes.data.count)}</span></h2>
        <div class="photos-grid">
          ${photosRes.data.items.map(p => `
            <button class="photo ${p.cls}" type="button" data-action="zoom" data-cls="${p.cls}" data-caption="${esc(p.caption)}" aria-label="${esc(p.caption)}">${esc(p.caption)}</button>
          `).join('') || emptyState('Sin fotos.', 'image')}
        </div>
      </div>`,
    info: `<div class="card card--pad">
        <h2 class="section-title" style="font-size:15px">Información</h2>
        <div class="info-grid">
          <div><span class="label">Ciudad</span>${esc(user.city)}, ${esc(user.country)}</div>
          <div><span class="label">Trabajo</span>${esc(user.work || '—')}</div>
          <div><span class="label">Estudios</span>${esc(user.education || '—')}</div>
          <div><span class="label">Cumpleaños</span>${esc(user.birthday || '—')}</div>
          ${user.site ? `<div><span class="label">Sitio web</span>${esc(user.site)}</div>` : ''}
          <div><span class="label">Amigos</span>${fmtNum(friendList.length)}</div>
        </div>
      </div>`
  }[tab] || '';

  const tabs = [
    ['wall', 'Muro'],
    ['friends', 'Amigos'],
    ['photos', 'Fotos'],
    ['info', 'Información']
  ];

  viewEl.innerHTML = `
    <section class="card">
      <div class="profile__cover ${user.cover || 'g5'}">
        <div class="profile__cover-text"><div class="city">${icon('pin')} ${esc(user.city)}, ${esc(user.country)}</div></div>
      </div>
      <div class="profile__head">
        <div class="profile__avatar">${avatarWithDot(user, 132)}</div>
        <h1 class="profile__name">${esc(fullName(user))}</h1>
        <p class="profile__status">${esc(user.status || '')} · <span style="color:var(--muted);font-size:12.5px">${esc(lastSeenText(user))}</span></p>
        <div class="profile__actions">${actions}</div>
        <div class="profile__counters">
          <div><b>${fmtNum(friendList.length)}</b><span>amigos</span></div>
          <div><b>${fmtNum(postsRes.data.count)}</b><span>publicaciones</span></div>
          <div><b>${fmtNum(photosRes.data.count)}</b><span>fotos</span></div>
          ${profile.mutual && profile.mutual.length ? `<div><b>${fmtNum(profile.mutual.length)}</b><span>en común</span></div>` : ''}
        </div>
      </div>
      <nav class="tabs">
        ${tabs.map(([key, label]) => `<a class="${tab === key ? 'is-active' : ''}" href="#/u/${user.id}${key === 'wall' ? '' : '/' + key}">${label}</a>`).join('')}
      </nav>
    </section>
    ${tabHtml}
  `;
  renderRail();
}

/* --------------------------------------------------------------- amigos */

async function renderFriends() {
  setActiveNav('friends');
  const { data } = await api.userFriends(store.me.id);
  const items = data.items.slice().sort((a, b) => Number(b.online) - Number(a.online));
  const online = items.filter(u => u.online).length;

  viewEl.innerHTML = `
    <h1 class="section-title">Amigos <span class="count">${fmtNum(items.length)}</span></h1>
    <div class="toolbar">
      <span class="chip">${icon('users')} ${fmtNum(online)} en línea</span>
      <input class="chip" id="friendFilter" placeholder="Filtrar por nombre" aria-label="Filtrar amigos"
        style="height:28px;width:220px;outline:none">
    </div>
    <div class="card">
      <div class="friend-list" id="friendList">
        ${items.map(u => `
          <div class="friend-row" data-name="${esc((u.first + ' ' + u.last + ' ' + u.city).toLowerCase())}">
            <a href="${profileHref(u.id)}">${avatarWithDot(u, 48)}</a>
            <div style="min-width:0">
              <a class="friend-row__name" href="${profileHref(u.id)}">${esc(fullName(u))}</a>
              <div class="friend-row__sub">${esc(u.online ? 'en línea' : lastSeenText(u))} · ${esc(u.city)}</div>
            </div>
            <div class="friend-row__actions">
              <button class="btn btn--ghost btn--sm" type="button" data-action="message-user" data-id="${u.id}">Escribir</button>
              <a class="btn btn--ghost btn--sm" href="${profileHref(u.id)}">Perfil</a>
            </div>
          </div>`).join('')}
      </div>
    </div>
  `;

  const filter = document.getElementById('friendFilter');
  filter.addEventListener('input', () => {
    const term = filter.value.trim().toLowerCase();
    document.querySelectorAll('#friendList .friend-row').forEach(row => {
      row.hidden = !!term && !row.dataset.name.includes(term);
    });
  });
  renderRail();
}

/* ------------------------------------------------------------- mensajería */

async function renderMessenger(chatId) {
  setActiveNav('im');
  const { data } = await api.chats();
  const chats = data.items;

  store.counts.unreadMessages = chats.reduce((n, c) => n + c.unread, 0);
  updateBadges();

  const chatList = chats.map(c => {
    const peer = userFor(c.userId);
    return `
      <a class="chat-item ${c.id === chatId ? 'is-active' : ''}" href="#/im/${c.id}">
        ${avatarWithDot(peer, 44)}
        <div class="chat-item__body">
          <div class="chat-item__name">${esc(fullName(peer))}</div>
          <div class="chat-item__preview">${c.lastFrom === 'me' ? 'Tú: ' : ''}${esc(c.preview)}</div>
        </div>
        <div class="chat-item__meta">
          <span class="chat-item__time">${esc(timeAgo(c.lastTs))}</span>
          ${c.unread ? `<span class="pill">${c.unread}</span>` : ''}
        </div>
      </a>`;
  }).join('');

  let pane = emptyState('Elige una conversación para empezar.', 'message');
  let headerHtml = '<div class="chat-pane__head"><span class="chat-pane__title">Mensajes</span></div>';

  if (chatId) {
    const { data: chat } = await api.chat(chatId);
    activePeerId = chat.peerId;
    const peer = userFor(chat.peerId);
    headerHtml = `
      <div class="chat-pane__head">
        <a class="btn--icon" href="#/im" aria-label="Volver a la lista" style="display:grid;place-items:center;width:32px;height:32px;border-radius:8px;color:var(--muted)">${icon('back')}</a>
        <a href="${profileHref(peer.id)}">${avatarWithDot(peer, 36)}</a>
        <div>
          <div class="chat-pane__title"><a href="${profileHref(peer.id)}" style="color:inherit">${esc(fullName(peer))}</a></div>
          <div class="chat-pane__sub">${esc(lastSeenText(peer))}</div>
        </div>
      </div>`;

    pane = `
      <div class="messages" id="messages">
        ${chat.messages.map(m => messageHtml(m, peer)).join('')}
      </div>
      <form class="composer-msg" data-chat-form="${chat.id}">
        <input type="text" name="text" placeholder="Escribe un mensaje…" aria-label="Mensaje" autocomplete="off" maxlength="2000">
        <button class="btn btn--primary" type="submit" aria-label="Enviar">${icon('send')}</button>
      </form>`;
  }

  viewEl.innerHTML = `
    <div class="messenger ${chatId ? 'has-chat' : ''}">
      <div class="chat-list">
        <div class="chat-list__head">Mensajes <span class="count" style="color:var(--muted);font-weight:400">${fmtNum(chats.length)}</span></div>
        <div class="chat-list__items">${chatList}</div>
      </div>
      <div class="chat-pane">
        ${headerHtml}
        ${pane}
      </div>
    </div>
  `;

  const messagesEl = document.getElementById('messages');
  if (messagesEl) messagesEl.scrollTop = messagesEl.scrollHeight;
  renderRail();
}

function messageHtml(m, peer) {
  const out = m.from === 'me';
  const author = out ? store.me : peer;
  return `
    <div class="msg ${out ? 'msg--out' : ''}">
      ${avatar(author, 28)}
      <div class="msg__bubble">${esc(m.text)}</div>
      <span class="msg__time">${esc(clock(m.ts))}</span>
    </div>`;
}

/* ------------------------------------------------------------ comunidades */

async function renderGroups() {
  setActiveNav('groups');
  const { data } = await api.groups();
  data.items.forEach(g => store.groups.set(g.id, g));

  viewEl.innerHTML = `
    <h1 class="section-title">Comunidades <span class="count">${fmtNum(data.items.length)}</span></h1>
    <div class="groups-grid">
      ${data.items.map(g => `
        <article class="group-card" data-group-card="${g.id}">
          <div class="group-card__head">
            ${avatar(g, 48, { square: true })}
            <div style="min-width:0">
              <a class="group-card__name" href="#/g/${g.id}">${esc(g.name)}</a>
              <div class="group-card__meta">${plural(g.members, 'miembro', 'miembros')}</div>
            </div>
          </div>
          <p class="group-card__desc">${esc(g.desc)}</p>
          <button class="btn ${g.joined ? 'btn--ghost' : 'btn--primary'} btn--sm" type="button"
            data-action="toggle-group" data-id="${g.id}" data-joined="${g.joined}">
            ${g.joined ? icon('check') + 'Unido' : 'Unirse'}
          </button>
        </article>`).join('')}
    </div>
  `;
  renderRail();
}

async function renderGroup(groupId) {
  setActiveNav('groups');
  const [{ data: group }] = await Promise.all([api.group(groupId)]);
  const { data: feed } = await api.feed({ groupId, count: 20 });

  viewEl.innerHTML = `
    <section class="card">
      <div class="group-head">
        ${avatar(group, 96, { square: true })}
        <div>
          <h1>${esc(group.name)}</h1>
          <div class="sub">${esc(group.topic)} · ${plural(group.members, 'miembro', 'miembros')}</div>
        </div>
        <button class="btn ${group.joined ? 'btn--ghost' : 'btn--primary'}" type="button" style="margin-left:auto"
          data-action="toggle-group" data-id="${group.id}" data-joined="${group.joined}">
          ${group.joined ? icon('check') + 'Unido' : 'Unirse'}
        </button>
      </div>
      <div class="card--pad" style="border-top:1px solid var(--border);font-size:13.5px;color:var(--text-soft)">${esc(group.desc)}</div>
    </section>
    ${group.joined ? `<div class="card">${composerHtml('Escribe en la comunidad…', group.id)}</div>` : ''}
    <div class="card">
      ${feed.items.map(postHtml).join('') || emptyState('Esta comunidad aún no tiene publicaciones.', 'groups')}
    </div>
  `;
  renderRail();
}

/* ---------------------------------------------------------------- fotos */

async function renderPhotos() {
  setActiveNav('photos');
  const { data } = await api.photos();
  viewEl.innerHTML = `
    <h1 class="section-title">Fotos <span class="count">${fmtNum(data.count)}</span></h1>
    <div class="card card--pad">
      <div class="photos-grid">
        ${data.items.map(p => {
          const owner = userFor(p.ownerId);
          return `<button class="photo ${p.cls}" type="button" data-action="zoom" data-cls="${p.cls}" data-caption="${esc(p.caption)} — ${esc(fullName(owner))}" aria-label="${esc(p.caption)}">${esc(p.caption)}</button>`;
        }).join('')}
      </div>
    </div>
  `;
  renderRail();
}

/* -------------------------------------------------------- notificaciones */

async function renderNotifications() {
  setActiveNav('notifications');
  const { data } = await api.notifications();
  const iconsByType = { like: 'heart', comment: 'comment', msg: 'message', friend: 'users' };
  const classByType = { like: 'notif__icon--like', comment: '', msg: 'notif__icon--msg', friend: 'notif__icon--friend' };

  viewEl.innerHTML = `
    <h1 class="section-title">Notificaciones ${data.unread ? `<span class="count">${fmtNum(data.unread)} sin leer</span>` : ''}</h1>
    <div class="card">
      ${data.items.map(n => {
        const actor = userFor(n.actorId);
        return `
          <div class="notif ${n.read ? '' : 'is-unread'}">
            <span class="notif__icon ${classByType[n.type] || ''}">${icon(iconsByType[n.type] || 'bell')}</span>
            <div style="min-width:0">
              <div class="notif__text">
                <a href="${profileHref(actor.id)}" style="font-weight:600;color:var(--text)">${esc(fullName(actor))}</a>
                ${esc(n.text)}
                ${n.postId ? `<a href="#/feed">ver publicación</a>` : ''}
              </div>
              <div class="notif__time">${esc(timeAgo(n.ts))}</div>
            </div>
          </div>`;
      }).join('') || emptyState('Sin notificaciones.', 'bell')}
    </div>
  `;

  if (data.unread) {
    setTimeout(async () => {
      await api.markNotificationsRead();
      store.counts.unreadNotifications = 0;
      store.counts.unreadMessages = 0;
      updateBadges();
    }, 1400);
  }
  renderRail();
}

/* -------------------------------------------------------------- búsqueda */

async function renderSearch(query) {
  setActiveNav('');
  const term = (query.get('q') || '').trim();
  document.getElementById('searchInput').value = term;

  if (!term) {
    viewEl.innerHTML = `<div class="card">${emptyState('Escribe algo para buscar personas, publicaciones o comunidades.', 'news')}</div>`;
    renderRail();
    return;
  }

  const { data } = await api.search(term);
  const total = data.users.length + data.posts.length + data.groups.length;

  viewEl.innerHTML = `
    <h1 class="section-title">Resultados para «${esc(term)}» <span class="count">${fmtNum(total)}</span></h1>

    ${data.users.length ? `
      <div class="card">
        <div class="card__head"><h2>Personas</h2></div>
        <div class="friend-list">
          ${data.users.map(u => `
            <div class="friend-row">
              <a href="${profileHref(u.id)}">${avatarWithDot(u, 48)}</a>
              <div><a class="friend-row__name" href="${profileHref(u.id)}">${esc(fullName(u))}</a>
                <div class="friend-row__sub">${esc(u.city)}, ${esc(u.country)}</div></div>
              <div class="friend-row__actions"><a class="btn btn--ghost btn--sm" href="${profileHref(u.id)}">Abrir</a></div>
            </div>`).join('')}
        </div>
      </div>` : ''}

    ${data.groups.length ? `
      <div class="card">
        <div class="card__head"><h2>Comunidades</h2></div>
        ${data.groups.map(g => `
          <div class="friend-row">
            ${avatar(g, 48, { square: true })}
            <div><a class="friend-row__name" href="#/g/${g.id}">${esc(g.name)}</a>
              <div class="friend-row__sub">${plural(g.members, 'miembro', 'miembros')}</div></div>
            <div class="friend-row__actions"><a class="btn btn--ghost btn--sm" href="#/g/${g.id}">Abrir</a></div>
          </div>`).join('')}
      </div>` : ''}

    ${data.posts.length ? `
      <div class="card">
        <div class="card__head"><h2>Publicaciones</h2></div>
        ${data.posts.map(postHtml).join('')}
      </div>` : ''}

    ${total === 0 ? `<div class="card">${emptyState('Nada encontrado. Prueba con otra palabra.', 'news')}</div>` : ''}
  `;
  renderRail();
}

/* ---------------------------------------------------------------- router */

async function route() {
  const { segs, query } = parseHash();
  viewEl.innerHTML = skeleton();

  try {
    if (segs.length === 0 || segs[0] === 'feed') return await renderFeed();
    if (segs[0] === 'me') return await renderProfile(store.me.id, segs[1]);
    if (segs[0] === 'u' && segs[1]) return await renderProfile(segs[1], segs[2]);
    if (segs[0] === 'friends') return await renderFriends();
    if (segs[0] === 'im') return await renderMessenger(segs[1]);
    if (segs[0] === 'groups') return await renderGroups();
    if (segs[0] === 'g' && segs[1]) return await renderGroup(segs[1]);
    if (segs[0] === 'photos') return await renderPhotos();
    if (segs[0] === 'notifications') return await renderNotifications();
    if (segs[0] === 'search') return await renderSearch(query);

    viewEl.innerHTML = `<div class="card">${emptyState('Página no encontrada.', 'news')}</div>`;
    renderRail();
  } catch (error) {
    console.error(error);
    viewEl.innerHTML = `<div class="card card--pad">
      <h2 class="section-title" style="font-size:15px">No se pudo cargar la vista</h2>
      <p style="color:var(--muted);font-size:13px">${esc(error.message || 'Error desconocido')}</p>
      <p style="font-size:12.5px;color:var(--muted)">Si estás abriendo el archivo con <code>file://</code>, sirve el sitio con un servidor local (por ejemplo <code>python3 -m http.server</code>).</p>
    </div>`;
  }
}

/* --------------------------------------------------------------- eventos */

function reloadRoute() {
  return route().then(() => window.scrollTo({ top: 0, behavior: 'instant' }));
}

async function appendPostToFeed(post) {
  const list = document.getElementById('feedList');
  if (!list) return;
  list.insertAdjacentHTML('afterbegin', postHtml(post));
}

async function handleAction(action, el) {
  const id = el.dataset.id;

  if (action === 'like') {
    const liked = el.classList.contains('is-liked');
    el.disabled = true;
    try {
      const { data } = liked ? await api.unlike(id) : await api.like(id);
      el.classList.toggle('is-liked', data.liked);
      el.setAttribute('aria-pressed', String(data.liked));
      el.querySelector('span').textContent = data.liked ? 'Te gusta' : 'Me gusta';
      const counter = document.querySelector(`[data-likes="${id}"]`);
      if (counter) counter.innerHTML = data.likeCount ? `${icon('heart')}<b>${fmtNum(data.likeCount)}</b>` : '';
    } catch (error) {
      toast(error.message);
    } finally {
      el.disabled = false;
    }
    return;
  }

  if (action === 'toggle-comments') {
    const postId = el.dataset.id;
    const box = document.querySelector(`[data-comments="${postId}"]`);
    if (!box) return;
    if (!box.hidden) {
      box.hidden = true;
      return;
    }
    if (!store.comments.has(postId)) {
      const { data } = await api.comments(postId);
      store.comments.set(postId, data.items);
    }
    box.innerHTML = commentsHtml(postId, store.comments.get(postId)) + commentFormHtml(postId);
    box.hidden = false;
    box.querySelector('input')?.focus();
    return;
  }

  if (action === 'share') {
    const url = `${location.origin}${location.pathname}#${location.hash || '#/feed'}`;
    try {
      await navigator.clipboard.writeText(url);
      toast('Enlace copiado al portapapeles');
    } catch {
      toast('Copia manual: ' + url);
    }
    return;
  }

  if (action === 'delete-post') {
    if (!confirm('¿Eliminar esta publicación?')) return;
    await api.deletePost(id);
    const article = document.querySelector(`[data-post="${id}"]`);
    article?.remove();
    toast('Publicación eliminada');
    return;
  }

  if (action === 'zoom') {
    openLightbox(el.dataset.cls, el.dataset.caption);
    return;
  }

  if (action === 'toggle-group') {
    const joined = el.dataset.joined === 'true';
    const { data } = joined ? await api.leave(id) : await api.join(id);
    el.dataset.joined = String(data.joined);
    el.classList.toggle('btn--primary', !data.joined);
    el.classList.toggle('btn--ghost', data.joined);
    el.innerHTML = data.joined ? `${icon('check')}Unido` : 'Unirse';
    const group = store.groups.get(id);
    if (group) group.joined = data.joined;
    const meta = document.querySelector(`[data-group-card="${id}"] .group-card__meta`);
    if (meta) meta.textContent = plural(data.members, 'miembro', 'miembros');
    toast(data.joined ? 'Te has unido a la comunidad' : 'Has salido de la comunidad');
    return;
  }

  if (action === 'toggle-friend') {
    const isFriend = el.dataset.friend === 'true';
    const { data } = isFriend ? await api.removeFriend(id) : await api.addFriend(id);
    el.dataset.friend = String(data.isFriend);
    el.innerHTML = data.isFriend ? `${icon('check')}Es tu amigo` : `${icon('plus')}Añadir a amigos`;
    store.me.friends = data.friends;
    toast(data.isFriend ? 'Ahora sois amigos' : 'Has dejado de seguir a esta persona');
    return;
  }

  if (action === 'message-user') {
    const chats = await api.chats();
    const existing = chats.data.items.find(c => c.userId === id);
    if (existing) {
      location.hash = `#/im/${existing.id}`;
    } else {
      toast('En esta demo solo existen cinco conversaciones de ejemplo');
      location.hash = '#/im';
    }
    return;
  }

  if (action === 'demo-edit') {
    toast('El perfil es de solo lectura en esta demo');
    return;
  }

  if (action === 'more-posts') {
    const { data } = await api.feed({ offset: store.feedOffset, count: 20 });
    const list = document.getElementById('feedList');
    list?.insertAdjacentHTML('beforeend', data.items.map(postHtml).join(''));
    store.feedOffset += data.items.length;
    if (store.feedOffset >= store.feedTotal) el.remove();
    return;
  }
}

function wireEvents() {
  viewEl.addEventListener('click', event => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    event.preventDefault();
    handleAction(target.dataset.action, target).catch(error => toast(error.message));
  });

  viewEl.addEventListener('submit', async event => {
    const composer = event.target.closest('[data-composer]');
    if (composer) {
      event.preventDefault();
      const textarea = composer.querySelector('textarea');
      const text = textarea.value.trim();
      if (!text) return;
      const button = composer.querySelector('button[type="submit"]');
      button.disabled = true;
      try {
        const { data } = await api.createPost(text, composer.dataset.group || null);
        textarea.value = '';
        toast('Publicación creada');
        const html = postHtml(data.post);
        const feedList = document.getElementById('feedList');
        if (feedList) feedList.insertAdjacentHTML('afterbegin', html);
        else if (location.hash.includes('#/g/')) await reloadRoute();
      } catch (error) {
        toast(error.message);
      } finally {
        button.disabled = false;
      }
      return;
    }

    const commentForm = event.target.closest('[data-comment-form]');
    if (commentForm) {
      event.preventDefault();
      const postId = commentForm.dataset.commentForm;
      const input = commentForm.querySelector('input');
      const text = input.value.trim();
      if (!text) return;
      try {
        const { data } = await api.addComment(postId, text);
        const cached = store.comments.get(postId) || [];
        cached.push(data.comment);
        store.comments.set(postId, cached);
        const box = document.querySelector(`[data-comments="${postId}"]`);
        box.querySelector('.comment-form').insertAdjacentHTML('beforebegin', commentsHtml(postId, [data.comment]));
        input.value = '';
        const counter = document.querySelector(`[data-count="${postId}"]`);
        if (counter) counter.innerHTML = `${icon('comment')}<b>${fmtNum(data.commentCount)}</b>`;
      } catch (error) {
        toast(error.message);
      }
      return;
    }

    const chatForm = event.target.closest('[data-chat-form]');
    if (chatForm) {
      event.preventDefault();
      const chatId = chatForm.dataset.chatForm;
      const input = chatForm.querySelector('input');
      const text = input.value.trim();
      if (!text) return;
      try {
        const { data } = await api.sendMessage(chatId, text);
        input.value = '';
        const messagesEl = document.getElementById('messages');
        messagesEl.insertAdjacentHTML('beforeend', messageHtml(data.message, userFor(currentPeerId())));
        messagesEl.scrollTop = messagesEl.scrollHeight;
        scheduleReplyPoll(chatId);
      } catch (error) {
        toast(error.message);
      }
      return;
    }
  });

  window.addEventListener('hashchange', () => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    route();
  });
}

let activePeerId = null;

function currentPeerId() {
  return activePeerId || 'u3';
}

function scheduleReplyPoll(chatId) {
  setTimeout(async () => {
    if (!location.hash.includes(`#/im/${chatId}`)) return;
    const { data: chat } = await api.chat(chatId);
    activePeerId = chat.peerId;
    const messagesEl = document.getElementById('messages');
    if (!messagesEl) return;
    const rendered = messagesEl.querySelectorAll('.msg').length;
    if (chat.messages.length <= rendered) return;
    chat.messages.slice(rendered).forEach(m => {
      messagesEl.insertAdjacentHTML('beforeend', messageHtml(m, userFor(chat.peerId)));
    });
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }, 3000);
}

/* ------------------------------------------------------------------ init */

async function boot() {
  initTheme();
  hydrateIcons();
  initLightbox();
  wireChrome();
  wireEvents();

  if ('serviceWorker' in navigator) {
    try {
      await navigator.serviceWorker.register(new URL('sw.js', document.baseURI), { scope: './' });
    } catch (error) {
      console.warn('Service Worker no registrado, se usa el modo local', error);
    }
  }

  await loadMe();
  await loadCatalogue();
  await route();
}

boot().catch(error => {
  console.error(error);
  viewEl.innerHTML = `<div class="card card--pad">Error al iniciar la demo: ${esc(error.message)}</div>`;
});
