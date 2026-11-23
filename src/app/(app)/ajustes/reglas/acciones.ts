'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { asegurarReglasBase } from '@/lib/datos/reglas';
import { prisma } from '@/lib/prisma';
import { normalizarTexto } from '@/lib/texto';
import { primerError, textoObligatorio, type ResultadoAccion } from '@/lib/validacion';

const esquema = z.object({
  palabraClave: textoObligatorio('Escribe la palabra clave', 60),
  categoriaId: textoObligatorio('Elige una categoría'),
  prioridad: z.coerce.number().int().min(1).max(999).default(100),
});

export async function crearRegla(
  _previo: ResultadoAccion,
  datos: FormData,
): Promise<ResultadoAccion> {
  const analisis = esquema.safeParse({
    palabraClave: datos.get('palabraClave') ?? '',
    categoriaId: datos.get('categoriaId') ?? '',
    prioridad: datos.get('prioridad') ?? 100,
  });
  if (!analisis.success) return { ok: false, error: primerError(analisis.error) };

  const { palabraClave, categoriaId, prioridad } = analisis.data;

  try {
    await prisma.reglaCategoria.create({
      data: {
        palabraClave,
        palabraClaveNorm: normalizarTexto(palabraClave),
        categoriaId,
        prioridad,
      },
    });
  } catch {
    return { ok: false, error: 'Esa palabra ya está asignada a esa categoría' };
  }

  revalidatePath('/ajustes/reglas');
  return { ok: true, mensaje: 'Regla creada' };
}

export async function borrarRegla(id: string): Promise<void> {
  await prisma.reglaCategoria.delete({ where: { id } });
  revalidatePath('/ajustes/reglas');
}

export async function alternarRegla(id: string, activa: boolean): Promise<void> {
  await prisma.reglaCategoria.update({ where: { id }, data: { activa } });
  revalidatePath('/ajustes/reglas');
}

export async function restaurarReglasBase(
  _previo: ResultadoAccion,
  _datos: FormData,
): Promise<ResultadoAccion> {
  const creadas = await asegurarReglasBase();
  revalidatePath('/ajustes/reglas');
  return {
    ok: true,
    mensaje:
      creadas === 0
        ? 'Ya tenías todas las reglas por defecto'
        : `${creadas} regla${creadas === 1 ? '' : 's'} añadida${creadas === 1 ? '' : 's'}`,
  };
}

/** Recategoriza los movimientos sin categoria aplicando las reglas activas. */
export async function reaplicarReglas(
  _previo: ResultadoAccion,
  _datos: FormData,
): Promise<ResultadoAccion> {
  const [reglas, sinCategoria] = await Promise.all([
    prisma.reglaCategoria.findMany({
      where: { activa: true },
      orderBy: [{ prioridad: 'asc' }],
    }),
    prisma.categoria.findFirst({ where: { esSinCategoria: true } }),
  ]);

  const movimientos = await prisma.movimiento.findMany({
    where: {
      tipo: 'GASTO',
      OR: [{ categoriaId: null }, ...(sinCategoria ? [{ categoriaId: sinCategoria.id }] : [])],
    },
    select: { id: true, concepto: true },
  });

  let cambiados = 0;
  for (const movimiento of movimientos) {
    const texto = normalizarTexto(movimiento.concepto);
    const regla = reglas.find((r) => r.palabraClaveNorm.length > 0 && texto.includes(r.palabraClaveNorm));
    if (!regla) continue;
    await prisma.movimiento.update({
      where: { id: movimiento.id },
      data: { categoriaId: regla.categoriaId },
    });
    cambiados++;
  }

  revalidatePath('/ajustes/reglas');
  revalidatePath('/movimientos');
  revalidatePath('/');
  return {
    ok: true,
    mensaje:
      cambiados === 0
        ? 'No había movimientos sin categoría que encajen'
        : `${cambiados} movimiento${cambiados === 1 ? '' : 's'} recategorizado${cambiados === 1 ? '' : 's'}`,
  };
}
