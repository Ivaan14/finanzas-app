import { NextResponse, type NextRequest } from 'next/server';

import { COOKIE_SESION, verificarSesion } from '@/lib/sesion';

/** Rutas accesibles sin sesion. */
const PUBLICAS = ['/login', '/api/webhooks'];

export async function middleware(peticion: NextRequest) {
  const { pathname } = peticion.nextUrl;

  const esPublica = PUBLICAS.some((ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`));

  const secreto = process.env.SESSION_SECRET ?? '';
  const autenticado =
    secreto.length >= 16 &&
    (await verificarSesion(secreto, peticion.cookies.get(COOKIE_SESION)?.value));

  if (esPublica) {
    // Con sesion activa, /login lleva directo al panel.
    if (pathname === '/login' && autenticado) {
      return NextResponse.redirect(new URL('/', peticion.url));
    }
    return NextResponse.next();
  }

  if (autenticado) return NextResponse.next();

  const destino = new URL('/login', peticion.url);
  if (pathname !== '/') destino.searchParams.set('volver', pathname);
  return NextResponse.redirect(destino);
}

export const config = {
  matcher: [
    // Todo salvo los estaticos de Next y los ficheros de /public
    // (iconos, manifiesto, favicon): esos los pide el navegador sin cookie.
    '/((?!_next/static|_next/image|.*\\.(?:png|svg|ico|webmanifest|txt|xml|webp|jpg|jpeg)$).*)',
  ],
};
