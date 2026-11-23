import 'server-only';

import { z } from 'zod';
import type { Prisma } from '@prisma/client';

import { categorizarPorReglas } from '@/lib/datos/reglas';
import { categoriaSinCategoria } from '@/lib/datos/categorias';
import { cuentaPorDefectoPago } from '@/lib/datos/cuentas';
import { hashMovimiento } from '@/lib/datos/movimientos';
import { calcularRedondeo, parsearImporte } from '@/lib/dinero';
import { desdeValorInputFecha } from '@/lib/fechas';
import { prisma } from '@/lib/prisma';
import { normalizarComercio, normalizarTexto } from '@/lib/texto';

/** Payload que manda el Atajo de iOS. */
export const esquemaPago = z.object({
  merchant: z.string().trim().min(1, 'Falta el comercio (merchant)').max(140),
  amount: z.union([z.string(), z.number()]),
  card: z.string().trim().max(120).optional().default(''),
  date: z.string().trim().max(60).optional(),
  notes: z.string().trim().max(500).optional(),
});

export type PagoEntrante = z.infer<typeof esquemaPago>;

export type ResultadoPago = {
  movimientoId: string;
  importe: string;
  comercio: string;
  fecha: string;
  cuenta: { id: string; nombre: string; porDefecto: boolean };
  categoria: { id: string; nombre: string } | null;
  reglaAplicada: string | null;
  redondeo: { importe: string; hucha: string } | null;
};

export type ErrorPago = { codigo: 400 | 409 | 500; mensaje: string };

/**
 * Fecha del pago. Acepta ISO ("2026-11-23T10:30:00Z"), "DD/MM/YYYY" y
 * "YYYY-MM-DD". Si no llega o no se entiende, usa el instante actual.
 */
export function parsearFechaPago(valor: string | undefined): Date {
  if (!valor || valor.length === 0) return new Date();

  const iso = new Date(valor);
  if (!Number.isNaN(iso.getTime()) && /\d{4}-\d{2}-\d{2}T/.test(valor)) return iso;

  const soloFecha = desdeValorInputFecha(valor);
  if (soloFecha) return soloFecha;

  if (!Number.isNaN(iso.getTime())) return iso;
  return new Date();
}

/** Busca la cuenta cuyo alias encaje con el texto de la tarjeta. */
async function resolverCuenta(card: string) {
  const texto = normalizarTexto(card);

  if (texto.length > 0) {
    const cuentas = await prisma.cuenta.findMany({ where: { activa: true } });
    const porAlias = cuentas.find((cuenta) => {
      if (!cuenta.aliasTarjeta) return false;
      const alias = normalizarTexto(cuenta.aliasTarjeta);
      if (alias.length === 0) return false;
      return texto.includes(alias) || alias.includes(texto);
    });
    if (porAlias) return { cuenta: porAlias, porDefecto: false };

    // Ultimos 4 digitos: "visa ••1234" encaja con una cuenta cuyo alias los lleve.
    const digitos = texto.replace(/\D/g, '').slice(-4);
    if (digitos.length === 4) {
      const porDigitos = cuentas.find((cuenta) =>
        (cuenta.aliasTarjeta ?? '').replace(/\D/g, '').endsWith(digitos),
      );
      if (porDigitos) return { cuenta: porDigitos, porDefecto: false };
    }
  }

  const defecto = await cuentaPorDefectoPago();
  return defecto ? { cuenta: defecto, porDefecto: true } : null;
}

/** Hucha principal y la cuenta donde vive su dinero. */
async function huchaPrincipal() {
  const ajustes = await prisma.ajustes.findUnique({ where: { id: 1 } });

  const hucha = ajustes?.huchaPrincipalId
    ? await prisma.hucha.findFirst({
        where: { id: ajustes.huchaPrincipalId, archivada: false },
      })
    : await prisma.hucha.findFirst({ where: { esPrincipal: true, archivada: false } });

  if (!hucha) return null;

  if (hucha.cuentaId) {
    const cuenta = await prisma.cuenta.findUnique({ where: { id: hucha.cuentaId } });
    if (cuenta && cuenta.activa) return { hucha, cuentaId: cuenta.id };
  }

  const ahorro = await prisma.cuenta.findFirst({
    where: { activa: true, tipo: 'AHORRO' },
    orderBy: { orden: 'asc' },
  });
  return ahorro ? { hucha, cuentaId: ahorro.id } : null;
}

/**
 * Registra un pago de Apple Pay: normaliza el importe, asigna cuenta y
 * categoria, y crea el redondeo a la hucha si esta activado.
 */
export async function registrarPago(
  datos: PagoEntrante,
  opciones: { esDemo?: boolean } = {},
): Promise<{ ok: true; resultado: ResultadoPago } | { ok: false; error: ErrorPago }> {
  const importe = parsearImporte(datos.amount);
  if (!importe || importe.lessThanOrEqualTo(0)) {
    return {
      ok: false,
      error: { codigo: 400, mensaje: 'El importe (amount) no es un número válido mayor que 0' },
    };
  }

  const destino = await resolverCuenta(datos.card ?? '');
  if (!destino) {
    return {
      ok: false,
      error: {
        codigo: 409,
        mensaje: 'No hay ninguna cuenta activa a la que asignar el pago. Crea una cuenta primero.',
      },
    };
  }

  const fecha = parsearFechaPago(datos.date);
  const coincidencia = await categorizarPorReglas(datos.merchant);
  const categoria = coincidencia
    ? { id: coincidencia.categoriaId, nombre: coincidencia.categoriaNombre }
    : await categoriaSinCategoria().then((c) => ({ id: c.id, nombre: c.nombre }));

  try {
    const salida = await prisma.$transaction(async (tx) => {
      const movimiento = await tx.movimiento.create({
        data: {
          fecha,
          importe,
          tipo: 'GASTO',
          concepto: datos.merchant,
          comercioNorm: normalizarComercio(datos.merchant) || null,
          notas: datos.notes ?? null,
          origen: 'WEBHOOK',
          esDemo: opciones.esDemo ?? false,
          cuentaId: destino.cuenta.id,
          categoriaId: categoria.id,
          hashDedupe: hashMovimiento(fecha, importe, datos.merchant),
        },
      });

      const ajustes = await tx.ajustes.findUnique({ where: { id: 1 } });
      if (!ajustes?.redondeoActivo) return { movimiento, redondeo: null };

      const vuelta = calcularRedondeo(importe);
      if (vuelta.lessThanOrEqualTo(0)) return { movimiento, redondeo: null };

      const principal = await huchaPrincipal();
      if (!principal || principal.cuentaId === destino.cuenta.id) {
        return { movimiento, redondeo: null };
      }

      await tx.movimiento.create({
        data: {
          fecha,
          importe: vuelta,
          tipo: 'TRANSFERENCIA',
          concepto: `Redondeo de ${datos.merchant}`,
          origen: 'REDONDEO',
          esDemo: opciones.esDemo ?? false,
          cuentaId: destino.cuenta.id,
          cuentaDestinoId: principal.cuentaId,
          huchaId: principal.hucha.id,
          redondeoDeId: movimiento.id,
        },
      });

      return {
        movimiento,
        redondeo: { importe: vuelta, hucha: principal.hucha.nombre },
      };
    });

    return {
      ok: true,
      resultado: {
        movimientoId: salida.movimiento.id,
        importe: salida.movimiento.importe.toFixed(2),
        comercio: salida.movimiento.concepto,
        fecha: salida.movimiento.fecha.toISOString(),
        cuenta: {
          id: destino.cuenta.id,
          nombre: destino.cuenta.nombre,
          porDefecto: destino.porDefecto,
        },
        categoria,
        reglaAplicada: coincidencia?.palabraClave ?? null,
        redondeo: salida.redondeo
          ? {
              importe: (salida.redondeo.importe as Prisma.Decimal).toFixed(2),
              hucha: salida.redondeo.hucha,
            }
          : null,
      },
    };
  } catch {
    return { ok: false, error: { codigo: 500, mensaje: 'No se ha podido guardar el pago' } };
  }
}
