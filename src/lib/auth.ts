import 'server-only';

import { timingSafeEqual, createHash } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { entorno, secretoSesion } from '@/lib/entorno';
import { prisma } from '@/lib/prisma';
import {
  COOKIE_SESION,
  DURACION_SESION_SEG,
  firmarSesion,
  verificarSesion,
} from '@/lib/sesion';

export const MAX_INTENTOS = 5;
export const VENTANA_INTENTOS_MIN = 15;

/**
 * Compara la contraseña en tiempo constante. Se hashea antes para que ambos
 * buffers midan lo mismo y timingSafeEqual no filtre la longitud real.
 */
export function contrasenaCorrecta(candidata: string): boolean {
  const esperada = entorno().APP_PASSWORD;
  const a = createHash('sha256').update(candidata, 'utf8').digest();
  const b = createHash('sha256').update(esperada, 'utf8').digest();
  return timingSafeEqual(a, b);
}

/** IP del cliente a partir de las cabeceras de proxy de Vercel. */
export function ipDesdeCabeceras(cabeceras: Headers): string {
  const reenviada = cabeceras.get('x-forwarded-for');
  if (reenviada) {
    const primera = reenviada.split(',')[0]?.trim();
    if (primera) return primera;
  }
  return cabeceras.get('x-real-ip') ?? 'desconocida';
}

export type EstadoLimite = {
  bloqueado: boolean;
  intentosRestantes: number;
  minutosEspera: number;
};

/** Cuenta los fallos de esa IP en la ventana y dice si esta bloqueada. */
export async function comprobarLimite(ip: string): Promise<EstadoLimite> {
  const desde = new Date(Date.now() - VENTANA_INTENTOS_MIN * 60_000);
  const fallos = await prisma.intentoLogin.findMany({
    where: { ip, exito: false, creadoEn: { gte: desde } },
    orderBy: { creadoEn: 'asc' },
    select: { creadoEn: true },
  });

  if (fallos.length < MAX_INTENTOS) {
    return {
      bloqueado: false,
      intentosRestantes: MAX_INTENTOS - fallos.length,
      minutosEspera: 0,
    };
  }

  const primero = fallos[0]!.creadoEn.getTime();
  const libreEn = primero + VENTANA_INTENTOS_MIN * 60_000;
  return {
    bloqueado: true,
    intentosRestantes: 0,
    minutosEspera: Math.max(1, Math.ceil((libreEn - Date.now()) / 60_000)),
  };
}

export async function registrarIntento(ip: string, exito: boolean): Promise<void> {
  await prisma.intentoLogin.create({ data: { ip, exito } });
  if (exito) {
    // Al entrar bien se limpia el historial de fallos de esa IP.
    await prisma.intentoLogin.deleteMany({ where: { ip, exito: false } });
  }
}

/** Borra registros de intentos de mas de un dia. */
export async function limpiarIntentosAntiguos(): Promise<void> {
  await prisma.intentoLogin.deleteMany({
    where: { creadoEn: { lt: new Date(Date.now() - 86_400_000) } },
  });
}

/**
 * Marca Secure solo cuando la peticion llega por HTTPS. Si se atara a
 * NODE_ENV, la cookie no viajaria al usar la app en la red de casa por
 * http://192.168.x.x y el login se quedaria en bucle.
 */
async function porHttps(): Promise<boolean> {
  const cabeceras = await headers();
  const protocolo = cabeceras.get('x-forwarded-proto');
  if (protocolo) return protocolo.split(',')[0]?.trim() === 'https';
  return false;
}

export async function crearSesion(): Promise<void> {
  const token = await firmarSesion(secretoSesion());
  const almacen = await cookies();
  almacen.set(COOKIE_SESION, token, {
    httpOnly: true,
    secure: await porHttps(),
    sameSite: 'lax',
    path: '/',
    maxAge: DURACION_SESION_SEG,
  });
}

export async function cerrarSesion(): Promise<void> {
  const almacen = await cookies();
  almacen.delete(COOKIE_SESION);
}

export async function haySesion(): Promise<boolean> {
  const almacen = await cookies();
  return verificarSesion(secretoSesion(), almacen.get(COOKIE_SESION)?.value);
}

/** Corta el render y manda a /login si no hay sesion valida. */
export async function requerirSesion(): Promise<void> {
  if (!(await haySesion())) redirect('/login');
}
