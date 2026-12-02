/**
 * Genera out/sw.js a partir de la plantilla y de lo que haya en out/.
 * Se ejecuta después de `next build`, cuando ya existe la exportación.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const RAIZ = process.cwd();
const SALIDA = join(RAIZ, 'out');
const BASE = process.env.GITHUB_ACTIONS === 'true' ? '/finanzas-app' : '';

/** Extensiones que vale la pena precachear para arrancar sin conexión. */
const PRECACHEABLES = new Set(['.html', '.js', '.css', '.woff2', '.svg', '.png', '.webmanifest']);

function recorrer(directorio) {
  const encontrados = [];
  for (const entrada of readdirSync(directorio)) {
    const ruta = join(directorio, entrada);
    if (statSync(ruta).isDirectory()) encontrados.push(...recorrer(ruta));
    else encontrados.push(ruta);
  }
  return encontrados;
}

const ficheros = recorrer(SALIDA)
  .map((ruta) => relative(SALIDA, ruta).split('\\').join('/'))
  .filter((ruta) => PRECACHEABLES.has(ruta.slice(ruta.lastIndexOf('.'))))
  // Los iconos grandes no hacen falta para arrancar y pesan.
  .filter((ruta) => !/icono-(512|maskable)\.png$/.test(ruta));

const recursos = ficheros.map((ruta) => `${BASE}/${ruta}`);

// La versión sale del contenido: si no cambia nada, el sw tampoco.
const huella = createHash('sha256');
for (const ruta of ficheros.sort()) {
  huella.update(ruta);
  huella.update(readFileSync(join(SALIDA, ruta)));
}
const version = huella.digest('hex').slice(0, 12);

const plantilla = readFileSync(join(RAIZ, 'sw', 'plantilla.js'), 'utf8');
const salida = plantilla
  .replace('__VERSION__', version)
  .replace('__BASE__', BASE)
  .replace('__RECURSOS__', JSON.stringify(recursos, null, 2));

writeFileSync(join(SALIDA, 'sw.js'), salida);
console.log(`sw.js generado · versión ${version} · ${recursos.length} recursos`);
