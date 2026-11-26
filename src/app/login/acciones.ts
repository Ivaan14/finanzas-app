'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import {
  comprobarLimite,
  contrasenaCorrecta,
  crearSesion,
  ipDesdeCabeceras,
  limpiarIntentosAntiguos,
  registrarIntento,
} from '@/lib/auth';

const esquema = z.object({
  contrasena: z.string().min(1, 'Escribe la contraseña'),
  volver: z.string().optional(),
});

export type EstadoLogin = { error?: string };

export async function entrar(
  _estadoPrevio: EstadoLogin,
  datos: FormData,
): Promise<EstadoLogin> {
  const analisis = esquema.safeParse({
    contrasena: datos.get('contrasena'),
    volver: datos.get('volver') ?? undefined,
  });

  if (!analisis.success) {
    return { error: analisis.error.issues[0]?.message ?? 'Datos invalidos' };
  }

  const ip = ipDesdeCabeceras(await headers());

  let limite;
  try {
    await limpiarIntentosAntiguos();
    limite = await comprobarLimite(ip);
  } catch {
    return { error: 'No se puede conectar con la base de datos. Revisa DATABASE_URL.' };
  }

  if (limite.bloqueado) {
    return {
      error: `Demasiados intentos. Prueba otra vez en ${limite.minutosEspera} min.`,
    };
  }

  let correcta = false;
  try {
    correcta = contrasenaCorrecta(analisis.data.contrasena);
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Configuracion invalida' };
  }

  await registrarIntento(ip, correcta);

  if (!correcta) {
    const restantes = limite.intentosRestantes - 1;
    return {
      error:
        restantes > 0
          ? `Contraseña incorrecta. Te quedan ${restantes} intento${restantes === 1 ? '' : 's'}.`
          : 'Contraseña incorrecta. Has agotado los intentos, espera 15 min.',
    };
  }

  await crearSesion();

  const destino = analisis.data.volver;
  redirect(destino && destino.startsWith('/') && !destino.startsWith('//') ? destino : '/');
}
