'use client';

/**
 * Almacen de la app: un unico documento JSON guardado en el navegador.
 *
 * No hay servidor ni base de datos. Los datos viven en localStorage del
 * dispositivo y no salen de el. Como la app se exporta estatica, el primer
 * render (el HTML generado en el build) no tiene acceso al navegador: por
 * eso el estado arranca vacio y se rellena al montar, con `cargado` como
 * senal para que las pantallas muestren su esqueleto mientras tanto.
 */

import { useSyncExternalStore } from 'react';

import { BASE_VACIA, accesosRapidosPorDefecto, baseInicial } from './base';
import { contarVisita } from './diagnostico';
import { VERSION_DATOS, type BaseDatos } from './tipos';

const CLAVE = 'finanzas:datos:v1';

let estado: BaseDatos = BASE_VACIA;
let cargado = false;
const suscriptores = new Set<() => void>();

function avisar() {
  for (const suscriptor of suscriptores) suscriptor();
}

function hayNavegador(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/** Completa un documento leido con los campos que falten. */
function sanear(crudo: unknown): BaseDatos | null {
  if (!crudo || typeof crudo !== 'object') return null;
  const dato = crudo as Partial<BaseDatos>;

  const lista = <T,>(valor: unknown): T[] => (Array.isArray(valor) ? (valor as T[]) : []);

  return {
    version: typeof dato.version === 'number' ? dato.version : VERSION_DATOS,
    cuentas: lista(dato.cuentas),
    categorias: lista(dato.categorias),
    movimientos: lista(dato.movimientos),
    reglas: lista(dato.reglas),
    presupuestos: lista(dato.presupuestos),
    recurrentes: lista(dato.recurrentes),
    huchas: lista(dato.huchas),
    objetivos: lista(dato.objetivos),
    accesosRapidos: lista(dato.accesosRapidos),
    ajustes: { ...BASE_VACIA.ajustes, ...(dato.ajustes ?? {}) },
    actualizadoEn: typeof dato.actualizadoEn === 'string' ? dato.actualizadoEn : '',
  };
}

function guardar(base: BaseDatos): void {
  if (!hayNavegador()) return;
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(base));
  } catch (error) {
    // Cuota llena o modo privado: la app sigue funcionando en memoria.
    console.warn('No se han podido guardar los datos', error);
  }
}

/**
 * Lee el navegador y publica el estado. Idempotente: llamarla dos veces
 * no hace nada la segunda.
 */
export function inicializar(): void {
  if (cargado || !hayNavegador()) return;

  let base: BaseDatos | null = null;
  try {
    const crudo = window.localStorage.getItem(CLAVE);
    if (crudo) base = sanear(JSON.parse(crudo));
  } catch {
    base = null;
  }

  if (!base) {
    base = baseInicial();
    guardar(base);
  } else if (base.accesosRapidos.length === 0 && base.categorias.length > 0) {
    // Documento de una version anterior: le faltan los accesos rapidos.
    base = { ...base, accesosRapidos: accesosRapidosPorDefecto(base.categorias) };
    guardar(base);
  } else if (base.categorias.length === 0) {
    // Documento a medias: al menos deja las categorias y reglas de serie.
    base = { ...base, ...baseInicial(), ...{ cuentas: base.cuentas, movimientos: base.movimientos } };
    guardar(base);
  }

  estado = base;
  cargado = true;
  contarVisita();

  // Pide al navegador que no borre estos datos para hacer sitio.
  if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
    void navigator.storage.persist().catch(() => undefined);
  }

  avisar();
}

function suscribir(escuchador: () => void): () => void {
  suscriptores.add(escuchador);
  return () => suscriptores.delete(escuchador);
}

function leer(): BaseDatos {
  return estado;
}

function leerEnServidor(): BaseDatos {
  return BASE_VACIA;
}

/** Documento completo. Se vuelve a renderizar en cada cambio. */
export function useBaseDatos(): BaseDatos {
  return useSyncExternalStore(suscribir, leer, leerEnServidor);
}

/** true cuando ya se ha leido el navegador. */
export function useCargado(): boolean {
  return useSyncExternalStore(
    suscribir,
    () => cargado,
    () => false,
  );
}

/** Cambia el documento y lo guarda. */
export function actualizar(cambio: (base: BaseDatos) => BaseDatos): void {
  const siguiente = { ...cambio(estado), actualizadoEn: new Date().toISOString() };
  estado = siguiente;
  guardar(siguiente);
  avisar();
}

/** Sustituye el documento entero (restaurar copia de seguridad). */
export function reemplazar(base: BaseDatos): void {
  const saneada = sanear(base);
  if (!saneada) throw new Error('El fichero no tiene el formato esperado');
  estado = saneada;
  guardar(saneada);
  avisar();
}

/** Documento actual fuera de React (exportar, calcular). */
export function instantanea(): BaseDatos {
  return estado;
}

/** Vacia la app y deja solo las categorias y reglas de serie. */
export function reiniciar(): void {
  const base = baseInicial();
  estado = base;
  guardar(base);
  avisar();
}
