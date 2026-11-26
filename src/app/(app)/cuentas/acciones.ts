'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { prisma } from '@/lib/prisma';
import {
  importe,
  interruptor,
  primerError,
  textoObligatorio,
  type ResultadoAccion,
} from '@/lib/validacion';

const esquemaCuenta = z.object({
  nombre: textoObligatorio('Ponle un nombre a la cuenta', 60),
  tipo: z.enum(['CORRIENTE', 'AHORRO', 'TARJETA', 'EFECTIVO']),
  saldoInicial: importe,
  aliasTarjeta: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color no válido'),
  activa: interruptor,
  esDefectoPago: interruptor,
});

function leer(datos: FormData) {
  return {
    nombre: datos.get('nombre'),
    tipo: datos.get('tipo'),
    saldoInicial: datos.get('saldoInicial') ?? '0',
    aliasTarjeta: datos.get('aliasTarjeta') ?? '',
    color: datos.get('color') ?? '#4f46e5',
    activa: datos.get('activa') ?? undefined,
    esDefectoPago: datos.get('esDefectoPago') ?? undefined,
  };
}

export async function crearCuenta(
  _previo: ResultadoAccion,
  datos: FormData,
): Promise<ResultadoAccion> {
  const analisis = esquemaCuenta.safeParse(leer(datos));
  if (!analisis.success) return { ok: false, error: primerError(analisis.error) };
  const valores = analisis.data;

  try {
    const total = await prisma.cuenta.count();
    await prisma.$transaction(async (tx) => {
      if (valores.esDefectoPago) {
        await tx.cuenta.updateMany({ data: { esDefectoPago: false } });
      }
      const creada = await tx.cuenta.create({
        data: { ...valores, orden: total },
      });
      if (valores.esDefectoPago) {
        await tx.ajustes.upsert({
          where: { id: 1 },
          create: { id: 1, cuentaDefectoPagoId: creada.id },
          update: { cuentaDefectoPagoId: creada.id },
        });
      }
    });
  } catch {
    return { ok: false, error: 'No se ha podido crear la cuenta' };
  }

  revalidatePath('/cuentas');
  revalidatePath('/');
  redirect('/cuentas');
}

export async function editarCuenta(
  id: string,
  _previo: ResultadoAccion,
  datos: FormData,
): Promise<ResultadoAccion> {
  const analisis = esquemaCuenta.safeParse(leer(datos));
  if (!analisis.success) return { ok: false, error: primerError(analisis.error) };
  const valores = analisis.data;

  try {
    await prisma.$transaction(async (tx) => {
      if (valores.esDefectoPago) {
        await tx.cuenta.updateMany({ data: { esDefectoPago: false } });
        await tx.ajustes.upsert({
          where: { id: 1 },
          create: { id: 1, cuentaDefectoPagoId: id },
          update: { cuentaDefectoPagoId: id },
        });
      }
      await tx.cuenta.update({ where: { id }, data: valores });
    });
  } catch {
    return { ok: false, error: 'No se ha podido guardar la cuenta' };
  }

  revalidatePath('/cuentas');
  revalidatePath(`/cuentas/${id}`);
  revalidatePath('/');
  redirect('/cuentas');
}

export async function borrarCuenta(
  id: string,
  _previo: ResultadoAccion,
  _datos: FormData,
): Promise<ResultadoAccion> {
  const movimientos = await prisma.movimiento.count({
    where: { OR: [{ cuentaId: id }, { cuentaDestinoId: id }] },
  });

  if (movimientos > 0) {
    return {
      ok: false,
      error: `La cuenta tiene ${movimientos} movimiento${movimientos === 1 ? '' : 's'}. Desactívala en vez de borrarla.`,
    };
  }

  try {
    await prisma.cuenta.delete({ where: { id } });
  } catch {
    return { ok: false, error: 'No se ha podido borrar la cuenta' };
  }

  revalidatePath('/cuentas');
  revalidatePath('/');
  redirect('/cuentas');
}
