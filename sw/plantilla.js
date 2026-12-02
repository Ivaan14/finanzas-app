/**
 * Service worker de Finanzas.
 *
 * Objetivo: que la app abra sin conexión. El riesgo de un service worker
 * es el contrario: dejar al usuario clavado en una versión antigua para
 * siempre. Por eso:
 *
 * - Los ficheros con hash en el nombre (los chunks de Next) se sirven de
 *   la caché sin preguntar: su contenido nunca cambia.
 * - El HTML va primero a la red, con un tope de 3 s, y solo tira de la
 *   caché si no hay cobertura. Así una versión nueva entra en cuanto hay
 *   internet.
 * - Al activarse una versión nueva se avisa a las pestañas abiertas.
 */

const VERSION = '__VERSION__';
const CACHE = `finanzas-${VERSION}`;
const BASE = '__BASE__';
const RECURSOS = __RECURSOS__;

const ESPERA_RED_MS = 3000;

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // addAll falla entero si un solo recurso falla; de uno en uno es
      // más lento pero una imagen caída no deja la app sin caché.
      await Promise.all(
        RECURSOS.map((ruta) =>
          cache.add(new Request(ruta, { cache: 'reload' })).catch(() => undefined),
        ),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    (async () => {
      const nombres = await caches.keys();
      await Promise.all(
        nombres.filter((nombre) => nombre.startsWith('finanzas-') && nombre !== CACHE).map((nombre) => caches.delete(nombre)),
      );
      await self.clients.claim();

      // Avisa a las pestañas abiertas de que hay versión nueva.
      const clientes = await self.clients.matchAll({ type: 'window' });
      for (const cliente of clientes) cliente.postMessage({ tipo: 'version-nueva', version: VERSION });
    })(),
  );
});

self.addEventListener('message', (evento) => {
  if (evento.data?.tipo === 'aplicar-ya') void self.skipWaiting();
});

/** Red con tope de tiempo: sin cobertura no se espera eternamente. */
async function redConTope(peticion) {
  const controlador = new AbortController();
  const reloj = setTimeout(() => controlador.abort(), ESPERA_RED_MS);
  try {
    return await fetch(peticion, { signal: controlador.signal });
  } finally {
    clearTimeout(reloj);
  }
}

self.addEventListener('fetch', (evento) => {
  const peticion = evento.request;
  if (peticion.method !== 'GET') return;

  const url = new URL(peticion.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(BASE)) return;

  // Navegación y HTML: la red manda, la caché es el plan B.
  const esNavegacion =
    peticion.mode === 'navigate' || peticion.headers.get('accept')?.includes('text/html');

  if (esNavegacion) {
    evento.respondWith(
      (async () => {
        try {
          const respuesta = await redConTope(peticion);
          const cache = await caches.open(CACHE);
          void cache.put(peticion, respuesta.clone());
          return respuesta;
        } catch {
          const cache = await caches.open(CACHE);
          // La exportación estática guarda cada ruta como index.html
          // dentro de su carpeta: /movimientos/ vive en
          // /movimientos/index.html. Sin esta traducción, cualquier
          // ruta sin conexión caería en el panel.
          const comoFichero = url.pathname.endsWith('/')
            ? `${url.pathname}index.html`
            : `${url.pathname}/index.html`;

          return (
            (await cache.match(peticion)) ??
            (await cache.match(comoFichero)) ??
            (await cache.match(`${BASE}/index.html`)) ??
            new Response('Sin conexión', { status: 503, statusText: 'Sin conexión' })
          );
        }
      })(),
    );
    return;
  }

  // Todo lo demás (chunks con hash, iconos, fuentes): caché primero.
  evento.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const guardado = await cache.match(peticion);
      if (guardado) return guardado;

      try {
        const respuesta = await fetch(peticion);
        if (respuesta.ok) void cache.put(peticion, respuesta.clone());
        return respuesta;
      } catch {
        return new Response('', { status: 504 });
      }
    })(),
  );
});
