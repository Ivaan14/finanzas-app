'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { hashMovimiento } from '@/lib/datos/movimientos';
import { prisma } from '@/lib/prisma';
import { normalizarComercio } from '@/lib/texto';
import {
  fecha as fechaValida,
  idOpcional,
  importePositivo,
  primerError,
  textoObligatorio,
  textoOpcional,
  type ResultadoAccion,
} from '@/lib/validacion';

const esquema = z
  .object({
    tipo: z.enum(['GASTO', 'INGRESO', 'TRANSFERENCIA']),
    fecha: fechaValida,
    importe: importePositivo,
    concepto: textoObligatorio('Escribe un concepto', 140),
    cuentaId: textoObligatorio('Elige una cuenta'),
    cuentaDestinoId: idOpcional,
    categoriaId: idOpcional,
    huchaId: idOpcional,
    notas: textoOpcional,
  })
  .superRefine((valores, ctx) => {
    if (valores.tipo !== 'TRANSFERENCIA') return;
    if (!valores.cuentaDestinoId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['cuentaDestinoId'],
        message: 'Elige la cuenta de destino',
      });
      return;
    }
    if (valores.cuentaDestinoId === valores.cuentaId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['cuentaDestinoId'],
        message: 'El origen y el destino tienen que ser cuentas distintas',
      });
    }
  });

function leer(datos: FormData) {
  return {
    tipo: datos.get('tipo'),
    fecha: datos.get('fecha') ?? '',
    importe: datos.get('importe') ?? '',
    concepto: datos.get('concepto') ?? '',
    cuentaId: datos.get('cuentaId') ?? '',
    cuentaDestinoId: datos.get('cuentaDestinoId') ?? '',
    categoriaId: datos.get('categoriaId') ?? '',
    huchaId: datos.get('huchaId') ?? '',
    notas: datos.get('notas') ?? '',
  };
}

function datosMovimiento(valores: z.infer<typeof esquema>) {
  const esTransferencia = valores.tipo === 'TRANSFERENCIA';
  return {
    tipo: valores.tipo,
    fecha: valores.fecha,
    importe: valores.importe,
    concepto: valores.concepto,
    comercioNorm: normalizarComercio(valores.concepto) || null,
    notas: valores.notas,
    cuentaId: valores.cuentaId,
    cuentaDestinoId: esTransferencia ? valores.cuentaDestinoId : null,
    categoriaId: esTransferencia ? null : valores.categoriaId,
    huchaId: esTransferencia ? valores.huchaId : null,
    hashDedupe: hashMovimiento(valores.fecha, valores.importe, valores.concepto),
  };
}

export async function crearMovimiento(
  _previo: ResultadoAccion,
  datos: FormData,
): Promise<ResultadoAccion> {
  const analisis = esquema.safeParse(leer(datos));
  if (!analisis.success) return { ok: false, error: primerError(analisis.error) };

  try {
    await prisma.movimiento.create({
      data: { ...datosMovimiento(analisis.data), origen: 'MANUAL' },
    });
  } catch {
    return { ok: false, error: 'No se ha podido guardar el movimiento' };
  }

  revalidatePath('/movimientos');
  revalidatePath('/cuentas');
  revalidatePath('/');
  redirect('/movimientos');
}

export async function editarMovimiento(
  id: string,
  _previo: ResultadoAccion,
  datos: FormData,
): Promise<ResultadoAccion> {
  const analisis = esquema.safeParse(leer(datos));
  if (!analisis.success) return { ok: false, error: primerError(analisis.error) };

  try {
    await prisma.movimiento.update({
      where: { id },
      data: datosMovimiento(analisis.data),
    });
  } catch {
    return { ok: false, error: 'No se ha podido guardar el movimiento' };
  }

  revalidatePath('/movimientos');
  revalidatePath('/cuentas');
  revalidatePath('/');
  redirect('/movimientos');
}

export async function borrarMovimiento(
  id: string,
  _previo: ResultadoAccion,
  _datos: FormData,
): Promise<ResultadoAccion> {
  try {
    // Si tenia redondeo asociado, se va con el (onDelete: Cascade).
    await prisma.movimiento.delete({ where: { id } });
  } catch {
    return { ok: false, error: 'No se ha podido borrar el movimiento' };
  }

  revalidatePath('/movimientos');
  revalidatePath('/cuentas');
  revalidatePath('/');
  redirect('/movimientos');
}
