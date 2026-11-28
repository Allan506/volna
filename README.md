# Volna — red social de demostración (estilo VK)

Clon funcional de una red social clásica con estética tipo VK: tres columnas, muro, feed,
amigos, mensajería, comunidades, fotos, notificaciones y búsqueda. **Sin registro**: la
sesión entra directamente con un usuario de demostración.

Incluye una **API REST propia** (`/api/v1/...`) servida por un Service Worker con
IndexedDB, documentada en [`api.html`](api.html). No hay servidor: todo corre en el navegador.

> **Aviso.** Proyecto de demostración técnica, **no afiliado a VK** ni a ninguna otra red
> social. No reproduce el código, la marca, el logo ni las imágenes de VK: el diseño y los
> datos son propios y ficticios. Las «fotos» son degradados generados por CSS.

## Qué incluye

| Área | Detalle |
| --- | --- |
| Feed | Publicar, «me gusta», comentar, borrar lo propio, paginación |
| Muro/perfil | Portada, contadores, pestañas de muro, amigos, fotos e información |
| Amigos | Lista con estado en línea, filtro y acceso al perfil o al chat |
| Mensajería | Lista de conversaciones, envío de mensajes y respuesta automática simulada |
| Comunidades | Listado, ficha y unirse/salir (actualiza el número de miembros) |
| Fotos | Galería global y por perfil con visor a pantalla completa |
| Notificaciones | Avisos por tipo, marca de leído y contador en la cabecera |
| Búsqueda | Global: personas, publicaciones y comunidades |
| Interfaz | Tema claro/oscuro, responsive (móvil con navegación horizontal) |

## API

Base: `/api/v1` (relativa al sitio). Sin autenticación.

```
GET    /api/v1/me
GET    /api/v1/users?q=
GET    /api/v1/users/:id
GET    /api/v1/users/:id/friends
POST   /api/v1/users/:id/friendship        DELETE para deshacer
GET    /api/v1/users/:id/posts
GET    /api/v1/feed?count=&offset=&groupId=
POST   /api/v1/posts                        { "text": "...", "groupId": null }
DELETE /api/v1/posts/:id
POST   /api/v1/posts/:id/like              DELETE para quitar
GET    /api/v1/posts/:id/comments
POST   /api/v1/posts/:id/comments           { "text": "..." }
GET    /api/v1/chats
GET    /api/v1/chats/:id
POST   /api/v1/chats/:id/messages           { "text": "..." }
GET    /api/v1/groups?q=
GET    /api/v1/groups/:id
POST   /api/v1/groups/:id/membership       DELETE para salir
GET    /api/v1/notifications
POST   /api/v1/notifications/read
GET    /api/v1/photos?ownerId=
GET    /api/v1/search?q=
POST   /api/v1/reset
```

Referencia completa con ejemplos: [`api.html`](api.html).

### Cómo funciona sin servidor

1. `sw.js` intercepta cualquier petición a `/api/v1/...` y la atiende él mismo.
2. `js/store.js` contiene los datos de ejemplo y la lógica; guarda el estado en **IndexedDB**,
   así que lo que publiques sigue ahí tras recargar.
3. Si el navegador no soporta Service Workers, `js/api.js` ejecuta el mismo backend en el
   hilo principal. Las rutas y respuestas son idénticas.

Puedes verlo en las herramientas de desarrollo → *Red*, con la cabecera
`X-Volna-Engine: service-worker` (o `local`).

## Estructura

```
index.html            Aplicación
api.html              Documentación de la API
sw.js                 Service Worker: sirve /api/v1
css/app.css           Estilos (temas, layout, componentes)
css/docs.css          Estilos de la documentación
js/store.js           Datos de ejemplo + backend en miniatura
js/api.js             Cliente HTTP (fetch + respaldo local)
js/ui.js              Iconos, avatares, fechas, avisos
js/app.js             Router, vistas y eventos
assets/logo.svg       Marca propia de la demo
```

## Desarrollo local

Cualquier servidor estático sirve:

```bash
python3 -m http.server 8000
# http://localhost:8000
```

No abras `index.html` con `file://`: los módulos ES y el Service Worker necesitan un origen
`http://` o `https://`.

## Despliegue

Publicado con GitHub Pages desde la rama `main` (raíz del repositorio). El archivo
`.nojekyll` evita que Pages procese el sitio con Jekyll.

Para reiniciar los datos de la demo: botón **«Reiniciar datos de demo»** en el menú lateral
o `POST /api/v1/reset`.
