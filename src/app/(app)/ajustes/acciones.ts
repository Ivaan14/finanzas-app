'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { cerrarSesion } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { registrarPago } from '@/lib/webhook/pago';
import {
  idOpcional,
  importe,
  interruptor,
  primerError,
  type ResultadoAccion,
} from '@/lib/validacion';

const esquema = z.object({
  redondeoActivo: interruptor,
  cuentaDefectoPagoId: idOpcional,
  huchaPrincipalId: idOpcional,
  umbralHormiga: importe,
  minRepeticionesHormiga: z.coerce.number().int().min(2).max(30),
  margenAlertaRitmo: z.coerce.number().int().min(0).max(100),
});

export async function guardarAjustes(
  _previo: ResultadoAccion,
  datos: FormData,
): Promise<ResultadoAccion> {
  const analisis = esquema.safeParse({
    redondeoActivo: datos.get('redondeoActivo') ?? undefined,
    cuentaDefectoPagoId: datos.get('cuentaDefectoPagoId') ?? '',
    huchaPrincipalId: datos.get('huchaPrincipalId') ?? '',
    umbralHormiga: datos.get('umbralHormiga') ?? '10',
    minRepeticionesHormiga: datos.get('minRepeticionesHormiga') ?? 4,
    margenAlertaRitmo: datos.get('margenAlertaRitmo') ?? 20,
  });
  if (!analisis.success) return { ok: false, error: primerError(analisis.error) };

  const valores = analisis.data;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.ajustes.upsert({
        where: { id: 1 },
        create: { id: 1, ...valores },
        update: valores,
      });

      if (valores.cuentaDefectoPagoId) {
        await tx.cuenta.updateMany({ data: { esDefectoPago: false } });
        await tx.cuenta.update({
          where: { id: valores.cuentaDefectoPagoId },
          data: { esDefectoPago: true },
        });
      }

      if (valores.huchaPrincipalId) {
        await tx.hucha.updateMany({ data: { esPrincipal: false } });
        await tx.hucha.update({
          where: { id: valores.huchaPrincipalId },
          data: { esPrincipal: true },
        });
      }
    });
  } catch {
    return { ok: false, error: 'No se han podido guardar los ajustes' };
  }

  revalidatePath('/ajustes');
  revalidatePath('/');
  return { ok: true, mensaje: 'Ajustes guardados' };
}

/** Crea un pago de ejemplo igual que lo haría el Atajo de iOS. */
export async function simularPagoApplePay(
  _previo: ResultadoAccion,
  datos: FormData,
): Promise<ResultadoAccion> {
  const comercio = (datos.get('comercio') as string | null)?.trim() || 'Mercadona';
  const cantidad = (datos.get('cantidad') as string | null)?.trim() || '3,40 €';

  const cuenta = await prisma.cuenta.findFirst({
    where: { activa: true },
    orderBy: [{ esDefectoPago: 'desc' }, { orden: 'asc' }],
  });

  const salida = await registrarPago({
    merchant: comercio,
    amount: cantidad,
    card: cuenta?.aliasTarjeta ?? '',
  });

  if (!salida.ok) return { ok: false, error: salida.error.mensaje };

  revalidatePath('/ajustes');
  revalidatePath('/movimientos');
  revalidatePath('/');

  const { resultado } = salida;
  const extra = resultado.redondeo
    ? ` Redondeo de ${resultado.redondeo.importe.replace('.', ',')} € a «${resultado.redondeo.hucha}».`
    : '';

  return {
    ok: true,
    mensaje: `Creado: ${resultado.comercio} en ${resultado.cuenta.nombre}, categoría «${resultado.categoria?.nombre ?? 'Sin categoría'}».${extra}`,
  };
}

/** Borra todo lo marcado como dato de prueba. */
export async function borrarDatosDemo(
  _previo: ResultadoAccion,
  datos: FormData,
): Promise<ResultadoAccion> {
  if (datos.get('confirmacion') !== 'BORRAR') {
    return { ok: false, error: 'Escribe BORRAR para confirmar' };
  }

  try {
    const movimientos = await prisma.movimiento.deleteMany({ where: { esDemo: true } });
    await prisma.gastoRecurrente.deleteMany({ where: { esDemo: true } });
    await prisma.hucha.deleteMany({ where: { esDemo: true } });
    await prisma.objetivoAhorroMensual.deleteMany({ where: { esDemo: true } });
    const cuentas = await prisma.cuenta.deleteMany({ where: { esDemo: true } });

    revalidatePath('/ajustes');
    revalidatePath('/movimientos');
    revalidatePath('/cuentas');
    revalidatePath('/huchas');
    revalidatePath('/');

    return {
      ok: true,
      mensaje: `Borrados ${movimientos.count} movimientos y ${cuentas.count} cuentas de prueba.`,
    };
  } catch {
    return { ok: false, error: 'No se han podido borrar los datos de prueba' };
  }
}

export async function salir(): Promise<void> {
  await cerrarSesion();
  redirect('/login');
}
