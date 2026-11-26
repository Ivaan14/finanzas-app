'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { prisma } from '@/lib/prisma';
import {
  idOpcional,
  importePositivo,
  primerError,
  textoObligatorio,
  type ResultadoAccion,
} from '@/lib/validacion';

const esquema = z.object({
  nombre: textoObligatorio('Ponle un nombre', 80),
  importe: importePositivo,
  diaDelMes: z.coerce.number().int().min(1, 'Entre 1 y 31').max(31, 'Entre 1 y 31'),
  tipo: z.enum(['GASTO', 'INGRESO']),
  cuentaId: textoObligatorio('Elige una cuenta'),
  categoriaId: idOpcional,
});

export async function crearRecurrente(
  _previo: ResultadoAccion,
  datos: FormData,
): Promise<ResultadoAccion> {
  const analisis = esquema.safeParse({
    nombre: datos.get('nombre') ?? '',
    importe: datos.get('importe') ?? '',
    diaDelMes: datos.get('diaDelMes') ?? '1',
    tipo: datos.get('tipo') ?? 'GASTO',
    cuentaId: datos.get('cuentaId') ?? '',
    categoriaId: datos.get('categoriaId') ?? '',
  });
  if (!analisis.success) return { ok: false, error: primerError(analisis.error) };

  try {
    await prisma.gastoRecurrente.create({ data: analisis.data });
  } catch {
    return { ok: false, error: 'No se ha podido guardar' };
  }

  revalidatePath('/ajustes/recurrentes');
  revalidatePath('/');
  return { ok: true, mensaje: 'Gasto recurrente añadido' };
}

export async function borrarRecurrente(id: string): Promise<void> {
  await prisma.gastoRecurrente.delete({ where: { id } });
  revalidatePath('/ajustes/recurrentes');
  revalidatePath('/');
}

export async function alternarRecurrente(id: string, activo: boolean): Promise<void> {
  await prisma.gastoRecurrente.update({ where: { id }, data: { activo } });
  revalidatePath('/ajustes/recurrentes');
  revalidatePath('/');
}
