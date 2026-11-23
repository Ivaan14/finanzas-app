'use server';

import { revalidatePath } from 'next/cache';

import { parsearImporte } from '@/lib/dinero';
import { anioMes } from '@/lib/fechas';
import { prisma } from '@/lib/prisma';
import type { ResultadoAccion } from '@/lib/validacion';

/** Guarda de golpe el presupuesto de cada categoría. Vacío o 0 = sin presupuesto. */
export async function guardarPresupuestos(
  _previo: ResultadoAccion,
  datos: FormData,
): Promise<ResultadoAccion> {
  const categorias = await prisma.categoria.findMany({ where: { tipo: 'GASTO' } });

  try {
    for (const categoria of categorias) {
      const bruto = datos.get(`presupuesto_${categoria.id}`);
      const texto = typeof bruto === 'string' ? bruto.trim() : '';

      if (texto.length === 0) {
        await prisma.presupuesto.deleteMany({ where: { categoriaId: categoria.id } });
        continue;
      }

      const importe = parsearImporte(texto);
      if (!importe) return { ok: false, error: `Importe no válido en ${categoria.nombre}` };

      if (importe.lessThanOrEqualTo(0)) {
        await prisma.presupuesto.deleteMany({ where: { categoriaId: categoria.id } });
        continue;
      }

      await prisma.presupuesto.upsert({
        where: { categoriaId: categoria.id },
        create: { categoriaId: categoria.id, importeMensual: importe },
        update: { importeMensual: importe, activo: true },
      });
    }
  } catch {
    return { ok: false, error: 'No se han podido guardar los presupuestos' };
  }

  revalidatePath('/ajustes/presupuestos');
  revalidatePath('/');
  return { ok: true, mensaje: 'Presupuestos guardados' };
}

/** Objetivo de ahorro del mes en curso. */
export async function guardarObjetivoAhorro(
  _previo: ResultadoAccion,
  datos: FormData,
): Promise<ResultadoAccion> {
  const bruto = datos.get('objetivo');
  const texto = typeof bruto === 'string' ? bruto.trim() : '';
  const { anio, mes } = anioMes();

  try {
    if (texto.length === 0) {
      await prisma.objetivoAhorroMensual.deleteMany({ where: { anio, mes } });
      revalidatePath('/ajustes/presupuestos');
      revalidatePath('/');
      return { ok: true, mensaje: 'Objetivo del mes eliminado' };
    }

    const importe = parsearImporte(texto);
    if (!importe) return { ok: false, error: 'Importe no válido' };

    await prisma.objetivoAhorroMensual.upsert({
      where: { anio_mes: { anio, mes } },
      create: { anio, mes, importe },
      update: { importe },
    });
  } catch {
    return { ok: false, error: 'No se ha podido guardar el objetivo' };
  }

  revalidatePath('/ajustes/presupuestos');
  revalidatePath('/');
  return { ok: true, mensaje: 'Objetivo guardado' };
}
