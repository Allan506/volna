/* ==========================================================================
   Volna — helpers de interfaz (iconos, avatares, fechas, avisos)
   ========================================================================== */

const ICONS = {
  user: '<circle cx="12" cy="8" r="3.6"></circle><path d="M4.5 20a7.5 7.5 0 0 1 15 0"></path>',
  news: '<path d="M4 5h12v14H4z"></path><path d="M16 9h4v8a2 2 0 0 1-2 2h-2z"></path><path d="M7 9h6M7 12.5h6M7 16h4"></path>',
  message: '<path d="M21 14.5a2 2 0 0 1-2 2H8l-4 3.5V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z"></path>',
  users: '<circle cx="9" cy="8" r="3.4"></circle><path d="M2.5 19.5a6.5 6.5 0 0 1 13 0"></path><path d="M16 5.4a3.4 3.4 0 0 1 0 6.3"></path><path d="M17.8 14.4a6.5 6.5 0 0 1 3.7 5.1"></path>',
  groups: '<path d="M3 7h18l-2 12H5z"></path><path d="M8 7V5a4 4 0 0 1 8 0v2"></path>',
  image: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"></rect><circle cx="8.5" cy="10" r="1.7"></circle><path d="m4 17 5-5 4 4 3-2.5 4 3.5"></path>',
  bell: '<path d="M18 8.5a6 6 0 1 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 14.5 18 8.5"></path><path d="M13.7 20a2 2 0 0 1-3.4 0"></path>',
  heart: '<path d="M20.8 4.9a5.4 5.4 0 0 0-7.7 0l-1.1 1-1.1-1a5.4 5.4 0 1 0-7.7 7.7l8.8 8.6 8.8-8.6a5.4 5.4 0 0 0 0-7.7z"></path>',
  comment: '<path d="M21 14a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z"></path>',
  share: '<path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"></path><path d="M16 6l-4-4-4 4"></path><path d="M12 2v13"></path>',
  send: '<path d="M21 3 10.5 13.5"></path><path d="M21 3l-6.5 18-4-8-8-4z"></path>',
  more: '<circle cx="5" cy="12" r="1.4"></circle><circle cx="12" cy="12" r="1.4"></circle><circle cx="19" cy="12" r="1.4"></circle>',
  back: '<path d="M19 12H5"></path><path d="m12 19-7-7 7-7"></path>',
  plus: '<path d="M12 5v14M5 12h14"></path>',
  check: '<path d="m4 12.5 5 5L20 6.5"></path>',
  earth: '<circle cx="12" cy="12" r="9"></circle><path d="M3 12h18"></path><path d="M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3"></path>',
  camera: '<path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"></path><circle cx="12" cy="13" r="3.2"></circle>',
  lock: '<rect x="4.5" y="10" width="15" height="10" rx="2.5"></rect><path d="M8 10V7a4 4 0 0 1 8 0v3"></path>',
  pin: '<path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11z"></path><circle cx="12" cy="10" r="2.6"></circle>',
  trash: '<path d="M4 7h16"></path><path d="M9 7V4.5h6V7"></path><path d="M6 7l1 13h10l1-13"></path>',
  smile: '<circle cx="12" cy="12" r="9"></circle><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"></path><circle cx="9" cy="10" r=".8" fill="currentColor"></circle><circle cx="15" cy="10" r=".8" fill="currentColor"></circle>'
};

export function icon(name, extraClass = '') {
  const path = ICONS[name];
  if (!path) return '';
  return `<svg class="icon ${extraClass}" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
}

export function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function fullName(user) {
  return user ? `${user.first} ${user.last}` : 'Usuario';
}

export function initials(user) {
  if (!user) return '?';
  return ((user.first || '')[0] || '') + ((user.last || '')[0] || '');
}

export function gradient(user) {
  const [a, b] = user && user.color ? user.color : ['#5b7cfa', '#2e4bd8'];
  return `linear-gradient(135deg, ${a}, ${b})`;
}

export function avatar(user, size = 48, opts = {}) {
  const cls = [`avatar`, `avatar--${size}`];
  if (opts.square) cls.push('avatar--group');
  const style = `background:${gradient(user)}`;
  const inner = opts.img
    ? `<img src="${esc(opts.img)}" alt="" width="${size}" height="${size}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">`
    : esc(initials(user));
  return `<span class="${cls.join(' ')}" style="${style}" aria-hidden="true">${inner}</span>`;
}

export function avatarWithDot(user, size = 48, opts = {}) {
  return `<span class="avatar-wrap">${avatar(user, size, opts)}${user && user.online ? '<span class="online-dot"></span>' : ''}</span>`;
}

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export function timeAgo(ts, nowTs = Date.now()) {
  const diff = Math.max(0, nowTs - ts);
  if (diff < MIN) return 'ahora mismo';
  if (diff < HOUR) {
    const m = Math.floor(diff / MIN);
    return `hace ${m} min`;
  }
  if (diff < DAY) {
    const h = Math.floor(diff / HOUR);
    return `hace ${h} h`;
  }
  if (diff < 2 * DAY) return 'ayer';
  if (diff < 7 * DAY) return `hace ${Math.floor(diff / DAY)} d`;
  return new Date(ts).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

export function clock(ts) {
  return new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}

const numFmt = new Intl.NumberFormat('es-ES');

export function fmtNum(n) {
  return numFmt.format(n);
}

export function plural(n, one, many) {
  return `${fmtNum(n)} ${n === 1 ? one : many}`;
}

export function lastSeenText(user) {
  if (!user) return '';
  if (user.online) return 'en línea';
  const diff = Date.now() - user.lastSeen;
  if (diff < 3 * MIN) return 'estuvo en línea hace un momento';
  if (diff < HOUR) return `estuvo en línea hace ${Math.floor(diff / MIN)} min`;
  if (diff < DAY) return `estuvo en línea hace ${Math.floor(diff / HOUR)} h`;
  return 'estuvo en línea hace tiempo';
}

let toastTimer = null;
export function toast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  requestAnimationFrame(() => el.classList.add('is-visible'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('is-visible');
    setTimeout(() => { el.hidden = true; }, 220);
  }, 2400);
}

export function openLightbox(cls, caption) {
  const box = document.getElementById('lightbox');
  const media = document.getElementById('lightboxMedia');
  const cap = document.getElementById('lightboxCaption');
  media.className = `lightbox__media ${cls}`;
  media.textContent = caption || '';
  cap.textContent = caption || '';
  box.hidden = false;
}

export function initLightbox() {
  const box = document.getElementById('lightbox');
  const close = () => { box.hidden = true; };
  box.querySelector('.lightbox__close').addEventListener('click', close);
  box.addEventListener('click', event => { if (event.target === box) close(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !box.hidden) close();
  });
}

export function emptyState(message, iconName = 'news') {
  return `<div class="empty">${icon(iconName)}<p>${esc(message)}</p></div>`;
}

export function skeleton(message = 'Cargando…') {
  return `<div class="skeleton">${esc(message)}</div>`;
}
