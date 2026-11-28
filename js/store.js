/* ==========================================================================
   Volna — backend de demostración
   Este archivo es un "servidor" en miniatura: contiene los datos de ejemplo,
   la lógica de negocio y un router HTTP. Se carga de dos formas:
     · en la página  (window.VolnaStore)  → respaldo si no hay Service Worker
     · en el SW      (self.VolnaStore)    → atiende las peticiones reales /api/v1
   La persistencia usa IndexedDB, compartida por ambos contextos.
   ========================================================================== */
(function (global) {
  'use strict';

  const DB_NAME = 'volna-social';
  const DB_VERSION = 1;
  const STORE = 'kv';
  const STATE_KEY = 'state';
  const ME = 'u1';

  let dbPromise = null;
  let memState = null;

  function db() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!global.indexedDB) return reject(new Error('IndexedDB no disponible'));
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function readState() {
    if (memState) return memState;
    try {
      const d = await db();
      memState = await new Promise((resolve, reject) => {
        const tx = d.transaction(STORE, 'readonly').objectStore(STORE).get(STATE_KEY);
        tx.onsuccess = () => resolve(tx.result || null);
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      memState = null;
    }
    if (!memState) {
      memState = seedState();
      await writeState(memState);
    }
    return memState;
  }

  async function writeState(s) {
    memState = s;
    try {
      const d = await db();
      await new Promise((resolve, reject) => {
        const tx = d.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(s, STATE_KEY);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      /* sin IndexedDB: la sesión vive solo en memoria */
    }
  }

  /* ---------------------------------------------------------------- datos */

  const MIN = 60 * 1000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;
  const now = Date.now();

  function seedState() {
    const users = [
      {
        id: 'u1', first: 'Alejandro', last: 'Ruiz', city: 'Madrid', country: 'España',
        status: 'Construyendo cosas para la web. Café y código.',
        work: 'Desarrollador front-end en Estudio Norte',
        education: 'Universidad Politécnica de Madrid',
        birthday: '12 de marzo', site: 'volna.demo/alejandro',
        online: true, lastSeen: now, cover: 'g5', color: ['#3f7bff', '#6f4bd8']
      },
      {
        id: 'u2', first: 'Iván', last: 'Petrov', city: 'San Petersburgo', country: 'Rusia',
        status: 'Fotografía nocturna y largas caminatas.',
        work: 'Fotógrafo independiente', education: 'Universidad Estatal de San Petersburgo',
        birthday: '4 de julio', online: true, lastSeen: now - 2 * MIN, cover: 'g7', color: ['#0f2027', '#2c5364']
      },
      {
        id: 'u3', first: 'Katia', last: 'Smirnova', city: 'Moscú', country: 'Rusia',
        status: 'Diseño de interfaces. Amo el minimalismo.',
        work: 'Diseñadora de producto en Yandex', education: 'HSE University',
        birthday: '21 de septiembre', online: true, lastSeen: now - 1 * MIN, cover: 'g4', color: ['#ee0979', '#ff6a00']
      },
      {
        id: 'u4', first: 'Dmitri', last: 'Sokolov', city: 'Kazán', country: 'Rusia',
        status: 'Backend, bases de datos y café frío.',
        work: 'Ingeniero de datos', education: 'Universidad Federal de Kazán',
        birthday: '2 de febrero', online: false, lastSeen: now - 4 * HOUR, cover: 'g6', color: ['#232526', '#414345']
      },
      {
        id: 'u5', first: 'Anastasia', last: 'Volkova', city: 'Kiev', country: 'Ucrania',
        status: 'Profesora de música. Piano los domingos.',
        work: 'Conservatorio de Kiev', education: 'Academia Nacional de Música',
        birthday: '30 de mayo', online: true, lastSeen: now - 6 * MIN, cover: 'g1', color: ['#2b5876', '#4e4376']
      },
      {
        id: 'u6', first: 'Pável', last: 'Kuznetsov', city: 'Novosibirsk', country: 'Rusia',
        status: 'Corro al amanecer. Maratones 2026.',
        work: 'Entrenador deportivo', education: 'Universidad Estatal de Novosibirsk',
        birthday: '18 de enero', online: false, lastSeen: now - 9 * HOUR, cover: 'g10', color: ['#134e5e', '#71b280']
      },
      {
        id: 'u7', first: 'Marina', last: 'Orlova', city: 'Barcelona', country: 'España',
        status: 'Cocino, viajo y escribo sobre ello.',
        work: 'Editora gastronómica', education: 'Universidad de Barcelona',
        birthday: '7 de agosto', online: true, lastSeen: now - 3 * MIN, cover: 'g2', color: ['#f7971e', '#ffd200']
      },
      {
        id: 'u8', first: 'Serguéi', last: 'Morozov', city: 'Ekaterimburgo', country: 'Rusia',
        status: 'Astronomía amateur. Cielo profundo.',
        work: 'Investigador en observatorio', education: 'Universidad Federal de los Urales',
        birthday: '11 de noviembre', online: false, lastSeen: now - 2 * DAY, cover: 'g8', color: ['#c31432', '#240b36']
      },
      {
        id: 'u9', first: 'Olga', last: 'Ivanova', city: 'Riga', country: 'Letonia',
        status: 'Traductora. Cuatro idiomas y contando.',
        work: 'Traductora freelance', education: 'Universidad de Letonia',
        birthday: '3 de abril', online: true, lastSeen: now - 12 * MIN, cover: 'g3', color: ['#11998e', '#38ef7d']
      },
      {
        id: 'u10', first: 'Nikita', last: 'Lébedev', city: 'Sofía', country: 'Bulgaria',
        status: 'Música clásica y sintetizadores analógicos.',
        work: 'Productor musical', education: 'Academia Nacional de Música de Sofía',
        birthday: '26 de junio', online: false, lastSeen: now - 3 * DAY, cover: 'g9', color: ['#0099f7', '#f11712']
      },
      {
        id: 'u11', first: 'Yulia', last: 'Sókolova', city: 'Buenos Aires', country: 'Argentina',
        status: 'Diseño editorial y tipografía.',
        work: 'Directora de arte', education: 'Universidad de Buenos Aires',
        birthday: '14 de octubre', online: true, lastSeen: now - 20 * MIN, cover: 'g4', color: ['#8e2de2', '#4a00e0']
      },
      {
        id: 'u12', first: 'Román', last: 'Zaitsev', city: 'Tiflis', country: 'Georgia',
        status: 'Montaña, cámara y té.',
        work: 'Guía de montaña', education: 'Universidad Estatal de Tiflis',
        birthday: '8 de diciembre', online: false, lastSeen: now - 8 * HOUR, cover: 'g5', color: ['#4568dc', '#b06ab3']
      },
      {
        id: 'u13', first: 'Vera', last: 'Pávlova', city: 'Viena', country: 'Austria',
        status: 'Arquitecta. Ciudades que respiran.',
        work: 'Estudio de arquitectura Wiene', education: 'TU Wien',
        birthday: '19 de febrero', online: true, lastSeen: now - 5 * MIN, cover: 'g6', color: ['#2c3e50', '#4ca1af']
      },
      {
        id: 'u14', first: 'Timur', last: 'Aliyev', city: 'Almatý', country: 'Kazajistán',
        status: 'Startups, logística y bici.',
        work: 'Fundador de una app de entregas', education: 'KIMEP University',
        birthday: '23 de julio', online: false, lastSeen: now - 30 * HOUR, cover: 'g2', color: ['#f12711', '#f5af19']
      }
    ];

    const edges = [
      ['u1', 'u2'], ['u1', 'u3'], ['u1', 'u4'], ['u1', 'u5'], ['u1', 'u7'],
      ['u1', 'u9'], ['u1', 'u11'], ['u2', 'u3'], ['u2', 'u8'], ['u2', 'u12'],
      ['u3', 'u4'], ['u3', 'u13'], ['u4', 'u2'], ['u4', 'u6'], ['u5', 'u10'],
      ['u5', 'u9'], ['u6', 'u12'], ['u7', 'u11'], ['u9', 'u13'], ['u10', 'u3'],
      ['u11', 'u13'], ['u12', 'u2'], ['u14', 'u4'], ['u14', 'u1']
    ];
    const friends = {};
    users.forEach(u => { friends[u.id] = []; });
    edges.forEach(([a, b]) => {
      friends[a].push(b);
      friends[b].push(a);
    });
    users.forEach(u => { u.friends = friends[u.id]; });

    const groups = [
      { id: 'g1', color: ['#203a43', '#2c5364'], name: 'Fotografía Nocturna', members: 18420, avatar: 'g7', topic: 'Luz, sombra y larga exposición', desc: 'Comparte tus mejores tomas después del atardecer. Consejos de exposición, ubicaciones y edición.' },
      { id: 'g2', color: ['#4568dc', '#b06ab3'], name: 'Programación Web', members: 45230, avatar: 'g5', topic: 'Front-end, back-end y todo lo demás', desc: 'Comunidad de desarrollo web: dudas, ofertas, artículos y proyectos abiertos.' },
      { id: 'g3', color: ['#f7971e', '#ffd200'], name: 'Cocina Fácil', members: 9210, avatar: 'g2', topic: 'Recetas para todos los días', desc: 'Recetas cortas, sin ingredientes imposibles. Sube tu plato de la semana.' },
      { id: 'g4', color: ['#0099f7', '#f11712'], name: 'Ciencia y Tecnología', members: 33150, avatar: 'g9', topic: 'Divulgación sin ruido', desc: 'Noticias, papers comentados y explicaciones sencillas de temas complejos.' },
      { id: 'g5', color: ['#2b5876', '#4e4376'], name: 'Música Clásica', members: 7890, avatar: 'g1', topic: 'De Bach a Pärt', desc: 'Grabaciones favoritas, conciertos y partituras para compartir.' },
      { id: 'g6', color: ['#134e5e', '#71b280'], name: 'Viajes por el Mundo', members: 21400, avatar: 'g10', topic: 'Rutas, mapas y consejos', desc: 'Itinerarios reales, presupuestos y fotos de camino.' }
    ];

    const posts = [
      {
        id: 'p1', authorId: 'u2', groupId: 'g1', ts: now - 22 * MIN,
        text: 'Anoche en el puerto: 30 segundos de exposición, ISO 100 y mucha paciencia con el viento.',
        media: { cls: 'g7', label: 'Puerto, 02:40' }, likes: ['u1', 'u3', 'u8', 'u12', 'u5'], reposts: 4,
        comments: [
          { id: 'c1', authorId: 'u8', text: 'El reflejo quedó perfecto. ¿Trípode o apoyo improvisado?', ts: now - 18 * MIN },
          { id: 'c2', authorId: 'u2', text: 'Trípode y temporizador de 10 s, nada más.', ts: now - 15 * MIN }
        ]
      },
      {
        id: 'p2', authorId: 'u3', ts: now - 1.2 * HOUR,
        text: 'Recordatorio: una interfaz que necesita un manual no está terminada.\n\nEstoy rehaciendo el panel de filtros y quitando la mitad de los controles. La otra mitad ahora hace más.',
        likes: ['u1', 'u4', 'u7', 'u11', 'u13'], reposts: 12, comments: [
          { id: 'c3', authorId: 'u13', text: 'La regla del 50 % también funciona en planos de planta.', ts: now - 1 * HOUR }
        ]
      },
      {
        id: 'p3', authorId: 'u1', ts: now - 3 * HOUR,
        text: 'Terminado el rediseño del feed. Tres columnas, 52 px de cabecera y cero modales. Me gusta cómo respira.',
        likes: ['u2', 'u3', 'u5', 'u9'], reposts: 2, comments: [
          { id: 'c4', authorId: 'u9', text: 'Se ve limpio. ¿La tipografía es del sistema?', ts: now - 2.6 * HOUR }
        ]
      },
      {
        id: 'p4', authorId: 'u7', groupId: 'g3', ts: now - 5 * HOUR,
        text: 'Sopa de tomate asada, 4 ingredientes y 25 minutos. El secreto: asar el tomate con un poco de azúcar moreno antes de triturar.',
        media: { cls: 'g2', label: 'Sopa de tomate' }, likes: ['u1', 'u5', 'u9', 'u11'], reposts: 9,
        comments: []
      },
      {
        id: 'p5', authorId: 'u4', groupId: 'g2', ts: now - 7 * HOUR,
        text: 'Hilo corto sobre por qué medimos antes de optimizar:\n\n1. La consulta lenta casi nunca es la que crees.\n2. Un índice mal puesto cuesta más que ninguno.\n3. El caché es el último recurso, no el primero.',
        likes: ['u1', 'u2', 'u3', 'u14'], reposts: 21, comments: [
          { id: 'c5', authorId: 'u14', text: 'El punto 3 me costó una semana de producción una vez.', ts: now - 6 * HOUR }
        ]
      },
      {
        id: 'p6', authorId: 'u5', ts: now - 9 * HOUR,
        text: 'Programa de conciertos de otoño listo. Habrá una sorpresa con cuerdas al final, pero no puedo decir nada todavía.',
        likes: ['u1', 'u10', 'u13'], reposts: 1, comments: []
      },
      {
        id: 'p7', authorId: 'u6', ts: now - 11 * HOUR,
        text: '28 km esta mañana con 2 °C. El primer kilómetro siempre es una mentira: el cuerpo dice que no y luego dice que sí.',
        media: { cls: 'g10', label: 'Ruta del río, 06:45' }, likes: ['u2', 'u12', 'u14'], reposts: 0, comments: []
      },
      {
        id: 'p8', authorId: 'u8', groupId: 'g4', ts: now - 20 * HOUR,
        text: 'Si tienes prismáticos y un cielo despejado esta semana, busca la constelación de Orión al sureste a las 23:00. La nebulosa se ve como una mancha difusa: eso ya es un logro desde la ciudad.',
        likes: ['u1', 'u2', 'u4', 'u13'], reposts: 15, comments: []
      },
      {
        id: 'p9', authorId: 'u13', ts: now - 26 * HOUR,
        text: 'Viena está llena de bancos donde nadie se sienta porque miran a una pared. Diseñar el espacio público también es diseñar la mirada.',
        media: { cls: 'g6', label: 'Banco, distrito 7' }, likes: ['u3', 'u11', 'u1'], reposts: 3, comments: []
      },
      {
        id: 'p10', authorId: 'u11', groupId: 'g2', ts: now - 30 * HOUR,
        text: 'Tipografía para interfaces: si tienes que elegir entre 5 tamaños y 4 pesos en una sola pantalla, el problema no es la fuente.',
        likes: ['u1', 'u3', 'u7'], reposts: 7, comments: []
      },
      {
        id: 'p11', authorId: 'u12', groupId: 'g6', ts: now - 2.2 * DAY,
        text: 'Ruta de tres días por Svaneti. Refugios abiertos hasta octubre, agua en cada pueblo y vistas que no se pueden fotografiar bien, aunque lo intenté.',
        media: { cls: 'g1', label: 'Svaneti, 2.100 m' }, likes: ['u2', 'u6', 'u9', 'u1'], reposts: 6, comments: []
      },
      {
        id: 'p12', authorId: 'u10', groupId: 'g5', ts: now - 2.8 * DAY,
        text: 'Escuchando la «Spiegel im Spiegel» de Arvo Pärt por décima vez esta semana. Hay obras que no se gastan.',
        likes: ['u5', 'u13', 'u1'], reposts: 2, comments: []
      },
      {
        id: 'p13', authorId: 'u9', ts: now - 3.4 * DAY,
        text: 'Traducir una broma es el ejercicio más honesto de humildad que conozco.',
        likes: ['u7', 'u11', 'u5', 'u1'], reposts: 1, comments: []
      },
      {
        id: 'p14', authorId: 'u14', ts: now - 4 * DAY,
        text: 'Buscamos una persona para el equipo de operaciones. No pedimos título, pedimos criterio y ganas de escribir documentación.',
        likes: ['u4', 'u1'], reposts: 5, comments: []
      }
    ];

    const chats = [
      {
        id: 'ch1', userId: 'u3', unread: 2,
        messages: [
          { id: 'm1', from: 'u3', text: '¿Viste el mockup del filtro nuevo?', ts: now - 42 * MIN },
          { id: 'm2', from: 'me', text: 'Sí, lo abrí esta mañana. Me gusta, pero sobra un botón.', ts: now - 38 * MIN },
          { id: 'm3', from: 'u3', text: '¿El de «aplicar y cerrar»?', ts: now - 12 * MIN },
          { id: 'm4', from: 'u3', text: 'Te paso la versión con una sola acción principal.', ts: now - 9 * MIN }
        ]
      },
      {
        id: 'ch2', userId: 'u2', unread: 0,
        messages: [
          { id: 'm5', from: 'me', text: 'La foto del puerto es brutal.', ts: now - 3 * HOUR },
          { id: 'm6', from: 'u2', text: '¡Gracias! Salí a las dos de la mañana congelándome.', ts: now - 2.8 * HOUR },
          { id: 'm7', from: 'me', text: '¿Vas a subir el resto de la serie?', ts: now - 2.7 * HOUR },
          { id: 'm8', from: 'u2', text: 'Esta semana. Te aviso cuando estén.', ts: now - 2.6 * HOUR }
        ]
      },
      {
        id: 'ch3', userId: 'u7', unread: 1,
        messages: [
          { id: 'm9', from: 'u7', text: 'Guardo tu receta de sopa, la hago el domingo.', ts: now - 5 * HOUR },
          { id: 'm10', from: 'me', text: 'Luego me cuentas si funciona el truco del azúcar.', ts: now - 4.5 * HOUR },
          { id: 'm11', from: 'u7', text: 'Trato hecho. Y si sale mal, culpo al horno.', ts: now - 44 * MIN }
        ]
      },
      {
        id: 'ch4', userId: 'u9', unread: 0,
        messages: [
          { id: 'm12', from: 'u9', text: '¿Traducimos el menú nuevo al español y al ruso?', ts: now - 26 * HOUR },
          { id: 'm13', from: 'me', text: 'Sí, empieza por el ruso que ahí me pierdo.', ts: now - 25 * HOUR }
        ]
      },
      {
        id: 'ch5', userId: 'u13', unread: 0,
        messages: [
          { id: 'm14', from: 'me', text: 'El texto de los bancos me dejó pensando.', ts: now - 2 * DAY },
          { id: 'm15', from: 'u13', text: 'Hay una exposición el jueves sobre eso. ¿Te apunto?', ts: now - 2 * DAY }
        ]
      }
    ];

    const notifications = [
      { id: 'n1', type: 'like', actorId: 'u3', postId: 'p3', text: 'le gustó tu publicación', ts: now - 35 * MIN, read: false },
      { id: 'n2', type: 'msg', actorId: 'u7', text: 'te envió un mensaje', ts: now - 44 * MIN, read: false },
      { id: 'n3', type: 'comment', actorId: 'u9', postId: 'p3', text: 'comentó tu publicación: «Se ve limpio…»', ts: now - 2.6 * HOUR, read: false },
      { id: 'n4', type: 'like', actorId: 'u5', postId: 'p3', text: 'le gustó tu publicación', ts: now - 2 * HOUR, read: true },
      { id: 'n5', type: 'friend', actorId: 'u14', text: 'empezó a seguirte', ts: now - 9 * HOUR, read: true },
      { id: 'n6', type: 'like', actorId: 'u2', postId: 'p3', text: 'le gustó tu publicación', ts: now - 3 * HOUR, read: true }
    ];

    const photos = [
      { id: 'ph1', ownerId: 'u2', cls: 'g7', caption: 'Puerto, 02:40', ts: now - 22 * MIN },
      { id: 'ph2', ownerId: 'u2', cls: 'g1', caption: 'Calle Nevski bajo la lluvia', ts: now - 2 * DAY },
      { id: 'ph3', ownerId: 'u2', cls: 'g6', caption: 'Tejados del centro', ts: now - 5 * DAY },
      { id: 'ph4', ownerId: 'u1', cls: 'g5', caption: 'Escritorio, 23:10', ts: now - 1 * DAY },
      { id: 'ph5', ownerId: 'u1', cls: 'g2', caption: 'Domingo de mercado', ts: now - 4 * DAY },
      { id: 'ph6', ownerId: 'u1', cls: 'g9', caption: 'Azotea al atardecer', ts: now - 8 * DAY },
      { id: 'ph7', ownerId: 'u7', cls: 'g2', caption: 'Sopa de tomate asada', ts: now - 5 * HOUR },
      { id: 'ph8', ownerId: 'u7', cls: 'g4', caption: 'Mercado de la Boquería', ts: now - 3 * DAY },
      { id: 'ph9', ownerId: 'u12', cls: 'g1', caption: 'Svaneti, 2.100 m', ts: now - 2.2 * DAY },
      { id: 'ph10', ownerId: 'u12', cls: 'g10', caption: 'Camino al refugio', ts: now - 6 * DAY },
      { id: 'ph11', ownerId: 'u13', cls: 'g6', caption: 'Banco, distrito 7', ts: now - 26 * HOUR },
      { id: 'ph12', ownerId: 'u13', cls: 'g5', caption: 'Patio interior', ts: now - 9 * DAY },
      { id: 'ph13', ownerId: 'u6', cls: 'g10', caption: 'Ruta del río, 06:45', ts: now - 11 * HOUR },
      { id: 'ph14', ownerId: 'u6', cls: 'g3', caption: 'Km 21', ts: now - 7 * DAY },
      { id: 'ph15', ownerId: 'u3', cls: 'g4', caption: 'Taller de tipografía', ts: now - 4 * DAY },
      { id: 'ph16', ownerId: 'u11', cls: 'g8', caption: 'Pruebas de impresión', ts: now - 6 * DAY },
      { id: 'ph17', ownerId: 'u9', cls: 'g3', caption: 'Riga, mañana de sábado', ts: now - 3 * DAY },
      { id: 'ph18', ownerId: 'u5', cls: 'g1', caption: 'Sala de ensayo', ts: now - 11 * DAY }
    ];

    return {
      version: 1,
      me: ME,
      users,
      groups,
      posts,
      chats,
      notifications,
      photos,
      myGroups: ['g1', 'g2', 'g3']
    };
  }

  /* ------------------------------------------------------------- utilidades */

  const clone = v => JSON.parse(JSON.stringify(v));
  const uid = prefix => prefix + Math.random().toString(36).slice(2, 9);
  const fail = (status, message) => ({ status, data: { error: message } });

  function withLikes(post) {
    return { ...post, likeCount: post.likes.length, commentCount: post.comments.length, liked: post.likes.includes(ME) };
  }

  function withUnread(chat) {
    const last = chat.messages[chat.messages.length - 1];
    return {
      id: chat.id,
      userId: chat.userId,
      unread: chat.unread,
      preview: last ? last.text : '',
      lastTs: last ? last.ts : 0,
      lastFrom: last ? last.from : null
    };
  }

  /* ------------------------------------------------------------- router API */

  async function handle(method, rawPath, body) {
    const url = new URL(rawPath, 'https://volna.local');
    // El sitio puede servirse desde un subdirectorio (p. ej. /volna/ en Pages),
    // así que la API se localiza por su marca y no por posición en la ruta.
    const marker = '/api/v1';
    const at = url.pathname.indexOf(marker);
    const rest = at === -1 ? url.pathname : url.pathname.slice(at + marker.length);
    const seg = rest.split('/').filter(Boolean);
    const q = url.searchParams;
    const s = await readState();
    const m = method.toUpperCase();

    const userById = id => s.users.find(u => u.id === id);
    const userOut = u => (u ? clone(u) : null);

    /* --- yo --- */
    if (seg[0] === 'me' && seg.length === 1 && m === 'GET') {
      const unreadMsgs = s.chats.reduce((n, c) => n + c.unread, 0);
      const unreadNotifs = s.notifications.filter(n => !n.read).length;
      return {
        status: 200,
        data: {
          user: userOut(userById(ME)),
          counts: {
            friends: userById(ME).friends.length,
            posts: s.posts.filter(p => p.authorId === ME).length,
            photos: s.photos.filter(p => p.ownerId === ME).length,
            groups: s.myGroups.length,
            unreadMessages: unreadMsgs,
            unreadNotifications: unreadNotifs
          }
        }
      };
    }

    /* --- usuarios --- */
    if (seg[0] === 'users') {
      if (seg.length === 1 && m === 'GET') {
        const term = (q.get('q') || '').toLowerCase().trim();
        const list = s.users
          .filter(u => u.id !== ME)
          .filter(u => !term || (u.first + ' ' + u.last).toLowerCase().includes(term) || u.city.toLowerCase().includes(term))
          .map(u => ({ ...clone(u), isFriend: userById(ME).friends.includes(u.id) }));
        return { status: 200, data: { count: list.length, items: list } };
      }
      if (seg.length === 2 && m === 'GET') {
        const u = userById(seg[1]);
        if (!u) return fail(404, 'Usuario no encontrado');
        return {
          status: 200,
          data: {
            user: userOut(u),
            isMe: u.id === ME,
            isFriend: userById(ME).friends.includes(u.id),
            mutual: u.id === ME ? [] : u.friends.filter(f => userById(ME).friends.includes(f)).map(userOut)
          }
        };
      }
      if (seg.length === 3 && seg[2] === 'friends' && m === 'GET') {
        const u = userById(seg[1]);
        if (!u) return fail(404, 'Usuario no encontrado');
        return { status: 200, data: { count: u.friends.length, items: u.friends.map(id => userOut(userById(id))) } };
      }
      if (seg.length === 3 && seg[2] === 'posts' && m === 'GET') {
        const list = s.posts.filter(p => p.authorId === seg[1]).sort((a, b) => b.ts - a.ts).map(p => withLikes(clone(p)));
        return { status: 200, data: { count: list.length, items: list } };
      }
      if (seg.length === 3 && seg[2] === 'friendship') {
        const u = userById(seg[1]);
        const me = userById(ME);
        if (!u) return fail(404, 'Usuario no encontrado');
        if (u.id === ME) return fail(422, 'No puedes seguirte a ti mismo');
        const already = me.friends.includes(u.id);
        if (m === 'POST' && !already) {
          me.friends.push(u.id);
          u.friends.push(ME);
        }
        if (m === 'DELETE' && already) {
          me.friends = me.friends.filter(id => id !== u.id);
          u.friends = u.friends.filter(id => id !== ME);
        }
        await writeState(s);
        return { status: 200, data: { id: u.id, isFriend: me.friends.includes(u.id), friends: clone(me.friends) } };
      }
    }

    /* --- muro / feed --- */
    if (seg[0] === 'feed' && m === 'GET') {
      const offset = Number(q.get('offset') || 0);
      const count = Math.min(Number(q.get('count') || 20), 50);
      const groupId = q.get('groupId');
      let list = s.posts.slice().sort((a, b) => b.ts - a.ts);
      if (groupId) list = list.filter(p => p.groupId === groupId);
      return {
        status: 200,
        data: { total: list.length, offset, count: list.slice(offset, offset + count).length, items: list.slice(offset, offset + count).map(p => withLikes(clone(p))) }
      };
    }

    /* --- publicaciones --- */
    if (seg[0] === 'posts') {
      if (seg.length === 1 && m === 'POST') {
        const text = (body && body.text || '').trim();
        if (!text) return fail(422, 'El texto es obligatorio');
        if (text.length > 2000) return fail(422, 'Máximo 2000 caracteres');
        const post = {
          id: uid('p'), authorId: ME, groupId: (body && body.groupId) || null, ts: Date.now(),
          text, media: null, likes: [], reposts: 0, comments: []
        };
        s.posts.push(post);
        await writeState(s);
        return { status: 201, data: { post: withLikes(clone(post)) } };
      }

      const post = s.posts.find(p => p.id === seg[1]);
      if (seg.length >= 2 && !post) return fail(404, 'Publicación no encontrada');

      if (seg.length === 2 && m === 'GET') {
        return { status: 200, data: { post: withLikes(clone(post)) } };
      }

      if (seg.length === 2 && m === 'DELETE') {
        if (post.authorId !== ME) return fail(403, 'Solo puedes borrar tus publicaciones');
        s.posts = s.posts.filter(p => p.id !== post.id);
        await writeState(s);
        return { status: 204, data: null };
      }

      if (seg.length === 3 && seg[2] === 'like') {
        const i = post.likes.indexOf(ME);
        if (m === 'POST' && i === -1) post.likes.push(ME);
        if (m === 'DELETE' && i !== -1) post.likes.splice(i, 1);
        await writeState(s);
        return { status: 200, data: { id: post.id, liked: post.likes.includes(ME), likeCount: post.likes.length } };
      }

      if (seg.length === 3 && seg[2] === 'comments') {
        if (m === 'GET') {
          return { status: 200, data: { count: post.comments.length, items: clone(post.comments) } };
        }
        if (m === 'POST') {
          const text = (body && body.text || '').trim();
          if (!text) return fail(422, 'El comentario está vacío');
          const comment = { id: uid('c'), authorId: ME, text: text.slice(0, 600), ts: Date.now() };
          post.comments.push(comment);
          await writeState(s);
          return { status: 201, data: { comment, commentCount: post.comments.length } };
        }
      }
    }

    /* --- chats --- */
    if (seg[0] === 'chats') {
      if (seg.length === 1 && m === 'GET') {
        const items = s.chats.slice().sort((a, b) => {
          const la = a.messages[a.messages.length - 1], lb = b.messages[b.messages.length - 1];
          return (lb ? lb.ts : 0) - (la ? la.ts : 0);
        }).map(withUnread);
        return { status: 200, data: { count: items.length, items } };
      }
      const chat = s.chats.find(c => c.id === seg[1]);
      if (seg.length >= 2 && !chat) return fail(404, 'Conversación no encontrada');

      if (seg.length === 2 && m === 'GET') {
        chat.unread = 0;
        await writeState(s);
        return { status: 200, data: { id: chat.id, peerId: chat.userId, messages: clone(chat.messages) } };
      }

      if (seg.length === 3 && seg[2] === 'messages') {
        if (m === 'GET') {
          return { status: 200, data: { count: chat.messages.length, items: clone(chat.messages) } };
        }
        if (m === 'POST') {
          const text = (body && body.text || '').trim();
          if (!text) return fail(422, 'El mensaje está vacío');
          const msg = { id: uid('m'), from: 'me', text: text.slice(0, 2000), ts: Date.now() };
          chat.messages.push(msg);
          await writeState(s);
          scheduleReply(chat.id);
          return { status: 201, data: { message: msg } };
        }
      }
    }

    /* --- comunidades --- */
    if (seg[0] === 'groups') {
      if (seg.length === 1 && m === 'GET') {
        const term = (q.get('q') || '').toLowerCase().trim();
        const items = s.groups
          .filter(g => !term || g.name.toLowerCase().includes(term))
          .map(g => ({ ...clone(g), joined: s.myGroups.includes(g.id) }));
        return { status: 200, data: { count: items.length, items } };
      }
      const group = s.groups.find(g => g.id === seg[1]);
      if (seg.length >= 2 && !group) return fail(404, 'Comunidad no encontrada');

      if (seg.length === 2 && m === 'GET') {
        return { status: 200, data: { ...clone(group), joined: s.myGroups.includes(group.id) } };
      }

      if (seg.length === 3 && seg[2] === 'membership') {
        const joined = s.myGroups.includes(group.id);
        if (m === 'POST' && !joined) {
          s.myGroups.push(group.id);
          group.members += 1;
        }
        if (m === 'DELETE' && joined) {
          s.myGroups = s.myGroups.filter(id => id !== group.id);
          group.members -= 1;
        }
        await writeState(s);
        return { status: 200, data: { id: group.id, joined: s.myGroups.includes(group.id), members: group.members } };
      }
    }

    /* --- notificaciones --- */
    if (seg[0] === 'notifications') {
      if (seg.length === 1 && m === 'GET') {
        const items = s.notifications.slice().sort((a, b) => b.ts - a.ts);
        return { status: 200, data: { unread: items.filter(n => !n.read).length, items: clone(items) } };
      }
      if (seg.length === 2 && seg[1] === 'read' && m === 'POST') {
        s.notifications.forEach(n => { n.read = true; });
        s.chats.forEach(c => { c.unread = 0; });
        await writeState(s);
        return { status: 200, data: { ok: true } };
      }
    }

    /* --- fotos --- */
    if (seg[0] === 'photos' && m === 'GET') {
      const ownerId = q.get('ownerId');
      const items = s.photos
        .filter(p => !ownerId || p.ownerId === ownerId)
        .slice()
        .sort((a, b) => b.ts - a.ts);
      return { status: 200, data: { count: items.length, items: clone(items) } };
    }

    /* --- búsqueda global --- */
    if (seg[0] === 'search' && m === 'GET') {
      const term = (q.get('q') || '').toLowerCase().trim();
      if (!term) return { status: 200, data: { users: [], posts: [], groups: [] } };
      return {
        status: 200,
        data: {
          users: s.users.filter(u => (u.first + ' ' + u.last + ' ' + u.city).toLowerCase().includes(term)).map(clone),
          posts: s.posts.filter(p => p.text.toLowerCase().includes(term)).slice(0, 10).map(p => withLikes(clone(p))),
          groups: s.groups.filter(g => (g.name + ' ' + g.desc).toLowerCase().includes(term)).map(clone)
        }
      };
    }

    /* --- mantenimiento de la demo --- */
    if (seg[0] === 'reset' && m === 'POST') {
      await writeState(seedState());
      return { status: 200, data: { ok: true } };
    }

    return fail(404, 'Ruta no encontrada: ' + method + ' ' + url.pathname);
  }

  /* Respuesta automática de la demo: hace que la mensajería se sienta viva. */
  const REPLIES = [
    'Recibido, lo miro y te digo algo en un rato.',
    'Me parece bien. ¿Lo dejamos así?',
    'Buena idea, no lo había pensado.',
    'Justo estaba con eso. Te paso algo luego.',
    'Perfecto, hablamos mañana sin falta.'
  ];

  let replyTimer = null;
  function scheduleReply(chatId) {
    if (global.setTimeout === undefined) return;
    clearTimeout(replyTimer);
    replyTimer = setTimeout(async () => {
      const s = await readState();
      const chat = s.chats.find(c => c.id === chatId);
      if (!chat) return;
      const last = chat.messages[chat.messages.length - 1];
      if (!last || last.from !== 'me') return;
      chat.messages.push({
        id: uid('m'),
        from: chat.userId,
        text: REPLIES[Math.floor(Math.random() * REPLIES.length)],
        ts: Date.now()
      });
      await writeState(s);
    }, 2600);
  }

  global.VolnaStore = {
    handle,
    reset: () => handle('POST', '/api/v1/reset'),
    me: ME
  };
})(typeof self !== 'undefined' ? self : window);
