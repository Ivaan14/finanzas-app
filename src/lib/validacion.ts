import { z } from 'zod';

import { parsearImporte } from '@/lib/dinero';
import { desdeValorInputFecha } from '@/lib/fechas';

/** Texto obligatorio recortado. */
export function textoObligatorio(mensaje: string, max = 160) {
  return z
    .string()
    .trim()
    .min(1, mensaje)
    .max(max, `Máximo ${max} caracteres`);
}

export const textoOpcional = z
  .string()
  .trim()
  .max(500)
  .optional()
  .transform((v) => (v && v.length > 0 ? v : null));

/** Importe en formato español -> Decimal positivo. */
export const importe = z
  .union([z.string(), z.number()])
  .transform((valor, ctx) => {
    const resultado = parsearImporte(valor as string | number);
    if (!resultado) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Importe no válido' });
      return z.NEVER;
    }
    return resultado;
  });

export const importePositivo = importe.refine((d) => d.greaterThan(0), {
  message: 'El importe tiene que ser mayor que 0',
});

/** "YYYY-MM-DD" o "DD/MM/YYYY" -> Date al mediodía de Madrid. */
export const fecha = z.string().transform((valor, ctx) => {
  const resultado = desdeValorInputFecha(valor);
  if (!resultado) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Fecha no válida' });
    return z.NEVER;
  }
  return resultado;
});

export const idOpcional = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : null));

/** Las casillas no marcadas no se envían: ausencia = false. */
export const interruptor = z
  .union([z.literal('on'), z.literal('true'), z.literal(''), z.undefined(), z.null()])
  .transform((v) => v === 'on' || v === 'true');

export type ResultadoAccion = { ok: boolean; error?: string; mensaje?: string };

/** Primer mensaje de error de un ZodError, listo para mostrar. */
export function primerError(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return 'Datos no válidos';
  return issue.message;
}
