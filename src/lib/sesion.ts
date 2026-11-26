/**
 * Firma y verificacion del token de sesion con HMAC-SHA256 via Web Crypto,
 * para que funcione igual en Node y en el runtime Edge del middleware.
 */

export const COOKIE_SESION = 'finanzas_sesion';
/** 30 dias. */
export const DURACION_SESION_SEG = 60 * 60 * 24 * 30;

type Carga = { emitido: number; expira: number };

function aBase64Url(bytes: Uint8Array): string {
  let binario = '';
  for (const b of bytes) binario += String.fromCharCode(b);
  return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function deBase64Url(texto: string): Uint8Array {
  const base = texto.replace(/-/g, '+').replace(/_/g, '/');
  const relleno = base.length % 4 === 0 ? base : base + '='.repeat(4 - (base.length % 4));
  const binario = atob(relleno);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

async function clave(secreto: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secreto),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

/** Devuelve "<cargaBase64Url>.<firmaBase64Url>". */
export async function firmarSesion(secreto: string, duracionSeg = DURACION_SESION_SEG): Promise<string> {
  const ahora = Math.floor(Date.now() / 1000);
  const carga: Carga = { emitido: ahora, expira: ahora + duracionSeg };
  const cuerpo = aBase64Url(new TextEncoder().encode(JSON.stringify(carga)));
  const firma = await crypto.subtle.sign('HMAC', await clave(secreto), new TextEncoder().encode(cuerpo));
  return `${cuerpo}.${aBase64Url(new Uint8Array(firma))}`;
}

/** true solo si la firma es valida y el token no ha expirado. */
export async function verificarSesion(secreto: string, token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const partes = token.split('.');
  if (partes.length !== 2) return false;
  const [cuerpo, firma] = partes as [string, string];

  let valida = false;
  try {
    valida = await crypto.subtle.verify(
      'HMAC',
      await clave(secreto),
      deBase64Url(firma),
      new TextEncoder().encode(cuerpo),
    );
  } catch {
    return false;
  }
  if (!valida) return false;

  try {
    const carga = JSON.parse(new TextDecoder().decode(deBase64Url(cuerpo))) as Partial<Carga>;
    if (typeof carga.expira !== 'number') return false;
    return carga.expira > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}
