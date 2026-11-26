import { timingSafeEqual, createHash } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';

import { esquemaPago, registrarPago } from '@/lib/webhook/pago';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Compara el token en tiempo constante. */
function tokenValido(cabecera: string | null): boolean {
  const esperado = process.env.WEBHOOK_SECRET;
  if (!esperado || esperado.length === 0) return false;
  if (!cabecera) return false;

  const prefijo = /^Bearer\s+(.+)$/i.exec(cabecera.trim());
  const recibido = prefijo?.[1]?.trim();
  if (!recibido) return false;

  const a = createHash('sha256').update(recibido, 'utf8').digest();
  const b = createHash('sha256').update(esperado, 'utf8').digest();
  return timingSafeEqual(a, b);
}

const SIN_CACHE = { 'Cache-Control': 'no-store' };

export async function POST(peticion: NextRequest) {
  if (!tokenValido(peticion.headers.get('authorization'))) {
    return NextResponse.json(
      { ok: false, error: 'Token no válido' },
      { status: 401, headers: SIN_CACHE },
    );
  }

  let cuerpo: unknown;
  try {
    cuerpo = await peticion.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'El cuerpo tiene que ser JSON' },
      { status: 400, headers: SIN_CACHE },
    );
  }

  const analisis = esquemaPago.safeParse(cuerpo);
  if (!analisis.success) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Payload no válido',
        detalles: analisis.error.issues.map((i) => ({
          campo: i.path.join('.'),
          mensaje: i.message,
        })),
      },
      { status: 400, headers: SIN_CACHE },
    );
  }

  const salida = await registrarPago(analisis.data);
  if (!salida.ok) {
    return NextResponse.json(
      { ok: false, error: salida.error.mensaje },
      { status: salida.error.codigo, headers: SIN_CACHE },
    );
  }

  return NextResponse.json(
    { ok: true, movimiento: salida.resultado },
    { status: 201, headers: SIN_CACHE },
  );
}

/** Comprobacion rapida desde el navegador o desde Atajos. */
export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      mensaje: 'Webhook de Apple Pay activo. Manda un POST con Authorization: Bearer <token>.',
      ejemplo: { merchant: 'Mercadona', amount: '3,40 €', card: 'Visa ••1234' },
    },
    { status: 200, headers: SIN_CACHE },
  );
}
