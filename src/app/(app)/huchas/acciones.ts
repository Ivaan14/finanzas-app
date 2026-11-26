'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { prisma } from '@/lib/prisma';
import {
  fecha as fechaValida,
  idOpcional,
  importe,
  importePositivo,
  interruptor,
  primerError,
  textoObligatorio,
  type ResultadoAccion,
} from '@/lib/validacion';

const esquema = z.object({
  nombre: textoObligatorio('Ponle un nombre a la hucha', 60),
  importeMeta: importe,
  fechaObjetivo: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  cuentaId: idOpcional,
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color no válido'),
  esPrincipal: interruptor,
  archivada: interruptor,
});

function leer(datos: FormData) {
  return {
    nombre: datos.get('nombre') ?? '',
    importeMeta: datos.get('importeMeta') ?? '0',
    fechaObjetivo: datos.get('fechaObjetivo') ?? '',
    cuentaId: datos.get('cuentaId') ?? '',
    color: datos.get('color') ?? '#0f9f6e',
    esPrincipal: datos.get('esPrincipal') ?? undefined,
    archivada: datos.get('archivada') ?? undefined,
  };
}

function prepararDatos(valores: z.infer<typeof esquema>) {
  const objetivo = valores.fechaObjetivo
    ? fechaValida.safeParse(valores.fechaObjetivo)
    : null;

  return {
    nombre: valores.nombre,
    importeMeta: valores.importeMeta,
    fechaObjetivo: objetivo?.success ? objetivo.data : null,
    cuentaId: valores.cuentaId,
    color: valores.color,
    esPrincipal: valores.esPrincipal,
    archivada: valores.archivada,
  };
}

export async function crearHucha(
  _previo: ResultadoAccion,
  datos: FormData,
): Promise<ResultadoAccion> {
  const analisis = esquema.safeParse(leer(datos));
  if (!analisis.success) return { ok: false, error: primerError(analisis.error) };
  const valores = prepararDatos(analisis.data);

  try {
    await prisma.$transaction(async (tx) => {
      if (valores.esPrincipal) await tx.hucha.updateMany({ data: { esPrincipal: false } });
      const creada = await tx.hucha.create({ data: valores });
      if (valores.esPrincipal) {
        await tx.ajustes.upsert({
          where: { id: 1 },
          create: { id: 1, huchaPrincipalId: creada.id },
          update: { huchaPrincipalId: creada.id },
        });
      }
    });
  } catch {
    return { ok: false, error: 'No se ha podido crear la hucha' };
  }

  revalidatePath('/huchas');
  revalidatePath('/');
  redirect('/huchas');
}

export async function editarHucha(
  id: string,
  _previo: ResultadoAccion,
  datos: FormData,
): Promise<ResultadoAccion> {
  const analisis = esquema.safeParse(leer(datos));
  if (!analisis.success) return { ok: false, error: primerError(analisis.error) };
  const valores = prepararDatos(analisis.data);

  try {
    await prisma.$transaction(async (tx) => {
      if (valores.esPrincipal) {
        await tx.hucha.updateMany({ data: { esPrincipal: false } });
        await tx.ajustes.upsert({
          where: { id: 1 },
          create: { id: 1, huchaPrincipalId: id },
          update: { huchaPrincipalId: id },
        });
      }
      await tx.hucha.update({ where: { id }, data: valores });
    });
  } catch {
    return { ok: false, error: 'No se ha podido guardar la hucha' };
  }

  revalidatePath('/huchas');
  revalidatePath('/');
  redirect('/huchas');
}

export async function borrarHucha(
  id: string,
  _previo: ResultadoAccion,
  _datos: FormData,
): Promise<ResultadoAccion> {
  try {
    // Los movimientos no se borran: solo dejan de apuntar a la hucha.
    await prisma.hucha.delete({ where: { id } });
  } catch {
    return { ok: false, error: 'No se ha podido borrar la hucha' };
  }

  revalidatePath('/huchas');
  revalidatePath('/');
  redirect('/huchas');
}

const esquemaAportacion = z.object({
  importe: importePositivo,
  cuentaOrigenId: textoObligatorio('Elige la cuenta de origen'),
  retirar: interruptor,
});

/** Mueve dinero entre la cuenta elegida y la cuenta de la hucha. */
export async function aportarAHucha(
  id: string,
  _previo: ResultadoAccion,
  datos: FormData,
): Promise<ResultadoAccion> {
  const analisis = esquemaAportacion.safeParse({
    importe: datos.get('importe') ?? '',
    cuentaOrigenId: datos.get('cuentaOrigenId') ?? '',
    retirar: datos.get('retirar') ?? undefined,
  });
  if (!analisis.success) return { ok: false, error: primerError(analisis.error) };

  const hucha = await prisma.hucha.findUnique({ where: { id } });
  if (!hucha) return { ok: false, error: 'La hucha ya no existe' };
  if (!hucha.cuentaId) {
    return {
      ok: false,
      error: 'Asigna primero una cuenta a la hucha para poder mover dinero.',
    };
  }
  if (hucha.cuentaId === analisis.data.cuentaOrigenId) {
    return { ok: false, error: 'Elige una cuenta distinta a la de la hucha' };
  }

  const { importe: cantidad, cuentaOrigenId, retirar } = analisis.data;

  try {
    await prisma.movimiento.create({
      data: {
        fecha: new Date(),
        importe: cantidad,
        tipo: 'TRANSFERENCIA',
        concepto: retirar ? `Retirada de ${hucha.nombre}` : `Aportación a ${hucha.nombre}`,
        origen: 'MANUAL',
        cuentaId: retirar ? hucha.cuentaId : cuentaOrigenId,
        cuentaDestinoId: retirar ? cuentaOrigenId : hucha.cuentaId,
        huchaId: hucha.id,
      },
    });
  } catch {
    return { ok: false, error: 'No se ha podido registrar el movimiento' };
  }

  revalidatePath('/huchas');
  revalidatePath(`/huchas/${id}`);
  revalidatePath('/movimientos');
  revalidatePath('/');
  return { ok: true, mensaje: retirar ? 'Retirada registrada' : 'Aportación registrada' };
}
