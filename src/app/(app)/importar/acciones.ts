'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import {
  guardarImportacion,
  previsualizar,
  type Previsualizacion,
} from '@/lib/datos/importacion';
import { prisma } from '@/lib/prisma';

const MAX_FILAS = 2000;

const esquemaPrevia = z.object({
  filas: z.array(z.array(z.string())).max(MAX_FILAS, `Máximo ${MAX_FILAS} filas por importación`),
  columnas: z.object({
    fecha: z.number().int().min(0),
    concepto: z.number().int().min(0),
    importe: z.number().int().min(0),
  }),
  invertirSigno: z.boolean(),
});

export type RespuestaPrevia =
  | { ok: true; previa: Previsualizacion }
  | { ok: false; error: string };

export async function previsualizarCsv(datos: unknown): Promise<RespuestaPrevia> {
  const analisis = esquemaPrevia.safeParse(datos);
  if (!analisis.success) {
    return { ok: false, error: analisis.error.issues[0]?.message ?? 'Datos no válidos' };
  }

  try {
    const previa = await previsualizar(
      analisis.data.filas,
      analisis.data.columnas,
      { invertirSigno: analisis.data.invertirSigno },
    );
    return { ok: true, previa };
  } catch {
    return { ok: false, error: 'No se ha podido analizar el fichero' };
  }
}

const esquemaImportar = z.object({
  cuentaId: z.string().min(1, 'Elige una cuenta'),
  filas: z
    .array(
      z.object({
        fechaIso: z.string().min(1),
        concepto: z.string().min(1),
        importe: z.string().min(1),
        tipo: z.enum(['GASTO', 'INGRESO']),
        categoriaId: z.string().nullable(),
      }),
    )
    .min(1, 'No hay nada que importar')
    .max(MAX_FILAS),
});

export type RespuestaImportar =
  | { ok: true; guardados: number }
  | { ok: false; error: string };

export async function importarCsv(datos: unknown): Promise<RespuestaImportar> {
  const analisis = esquemaImportar.safeParse(datos);
  if (!analisis.success) {
    return { ok: false, error: analisis.error.issues[0]?.message ?? 'Datos no válidos' };
  }

  const cuenta = await prisma.cuenta.findUnique({ where: { id: analisis.data.cuentaId } });
  if (!cuenta) return { ok: false, error: 'La cuenta ya no existe' };

  try {
    const guardados = await guardarImportacion(analisis.data.filas, cuenta.id);
    revalidatePath('/movimientos');
    revalidatePath('/cuentas');
    revalidatePath('/');
    return { ok: true, guardados };
  } catch {
    return { ok: false, error: 'No se han podido guardar los movimientos' };
  }
}
