import { z } from 'zod';

const esquema = z.object({
  DATABASE_URL: z.string().min(1, 'Falta DATABASE_URL'),
  DIRECT_URL: z.string().min(1).optional(),
  APP_PASSWORD: z.string().min(1, 'Falta APP_PASSWORD'),
  SESSION_SECRET: z.string().min(16, 'SESSION_SECRET necesita 16+ caracteres'),
  WEBHOOK_SECRET: z.string().min(8, 'WEBHOOK_SECRET necesita 8+ caracteres'),
  APP_URL: z.string().optional(),
});

export type Entorno = z.infer<typeof esquema>;

let cache: Entorno | null = null;

/** Lee y valida las variables de entorno. Lanza error con la lista de fallos. */
export function entorno(): Entorno {
  if (cache) return cache;
  const resultado = esquema.safeParse(process.env);
  if (!resultado.success) {
    const fallos = resultado.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
    throw new Error(`Configuracion invalida -> ${fallos.join(' | ')}`);
  }
  cache = resultado.data;
  return cache;
}

/** Secreto de sesion; disponible tambien en el runtime Edge del middleware. */
export function secretoSesion(): string {
  const valor = process.env.SESSION_SECRET;
  if (!valor || valor.length < 16) {
    throw new Error('SESSION_SECRET no configurado (minimo 16 caracteres)');
  }
  return valor;
}

/** URL publica de la app, para construir la URL del webhook en Ajustes. */
export function urlApp(): string | null {
  const explicita = process.env.APP_URL;
  if (explicita && explicita.length > 0) return explicita.replace(/\/$/, '');
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  if (vercel && vercel.length > 0) return `https://${vercel.replace(/\/$/, '')}`;
  return null;
}
