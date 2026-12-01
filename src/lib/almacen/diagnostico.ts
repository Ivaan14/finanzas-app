'use client';

/**
 * Comprobaciones sobre el almacenamiento del navegador.
 *
 * En iOS, Safari borra lo guardado en dos casos tipicos: la navegacion
 * privada (al cerrar la pestaña) y la prevencion de seguimiento (sitios
 * que no se visitan en 7 dias). La app no puede impedirlo, pero si
 * avisar antes de que el usuario pierda meses de registros.
 */

const CLAVE_PRUEBA = 'finanzas:prueba';
const CLAVE_VISITAS = 'finanzas:visitas';
const CLAVE_COPIA = 'finanzas:ultima-copia';

export type EstadoAlmacen = {
  /** El navegador deja escribir y leer. */
  escribe: boolean;
  /** El navegador promete no borrarlo para hacer sitio. null = no lo dice. */
  persistente: boolean | null;
  /** Espacio disponible en MB, si el navegador lo cuenta. */
  cuotaMB: number | null;
  /** Veces que se ha abierto la app en este navegador. */
  visitas: number;
  /** Días desde la última copia de seguridad descargada. null = ninguna. */
  diasSinCopia: number | null;
};

/** Escribe y lee una clave de prueba. */
function sabeEscribir(): boolean {
  try {
    window.localStorage.setItem(CLAVE_PRUEBA, '1');
    const vale = window.localStorage.getItem(CLAVE_PRUEBA) === '1';
    window.localStorage.removeItem(CLAVE_PRUEBA);
    return vale;
  } catch {
    return false;
  }
}

/** Suma uno al contador de visitas y lo devuelve. */
export function contarVisita(): number {
  try {
    const previas = Number(window.localStorage.getItem(CLAVE_VISITAS) ?? '0');
    const total = Number.isFinite(previas) ? previas + 1 : 1;
    window.localStorage.setItem(CLAVE_VISITAS, String(total));
    return total;
  } catch {
    return 0;
  }
}

export function anotarCopia(): void {
  try {
    window.localStorage.setItem(CLAVE_COPIA, new Date().toISOString());
  } catch {
    // Si no deja escribir, el aviso de copia es el menor de los problemas.
  }
}

function diasSinCopia(): number | null {
  try {
    const ultima = window.localStorage.getItem(CLAVE_COPIA);
    if (!ultima) return null;
    const dias = (Date.now() - new Date(ultima).getTime()) / 86_400_000;
    return Number.isFinite(dias) ? Math.floor(dias) : null;
  } catch {
    return null;
  }
}

export async function revisarAlmacen(): Promise<EstadoAlmacen> {
  if (typeof window === 'undefined') {
    return { escribe: false, persistente: null, cuotaMB: null, visitas: 0, diasSinCopia: null };
  }

  const escribe = sabeEscribir();

  let persistente: boolean | null = null;
  let cuotaMB: number | null = null;

  try {
    if (navigator.storage?.persisted) persistente = await navigator.storage.persisted();
    if (navigator.storage?.estimate) {
      const { quota } = await navigator.storage.estimate();
      if (typeof quota === 'number') cuotaMB = Math.round(quota / 1_048_576);
    }
  } catch {
    // Safari antiguo no implementa storage.estimate: nos quedamos sin dato.
  }

  let visitas = 0;
  try {
    visitas = Number(window.localStorage.getItem(CLAVE_VISITAS) ?? '0');
  } catch {
    visitas = 0;
  }

  return { escribe, persistente, cuotaMB, visitas, diasSinCopia: diasSinCopia() };
}

/**
 * Señales de que el navegador no va a conservar los datos. Una cuota
 * ridicula es el sintoma clasico de la navegacion privada en iOS.
 */
export function pintaMal(estado: EstadoAlmacen): boolean {
  if (!estado.escribe) return true;
  if (estado.cuotaMB !== null && estado.cuotaMB < 50) return true;
  return false;
}
