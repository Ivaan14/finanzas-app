import 'server-only';

import { Prisma, type Cuenta, type TipoCuenta } from '@prisma/client';

import { CERO, dinero } from '@/lib/dinero';
import { prisma } from '@/lib/prisma';

export type CuentaConSaldo = Cuenta & { saldo: Prisma.Decimal };

/** Cuentas que suman al "gasto diario seguro": liquidez disponible. */
export const TIPOS_LIQUIDOS: TipoCuenta[] = ['CORRIENTE', 'EFECTIVO'];

/**
 * Saldo por cuenta: saldoInicial + ingresos - gastos - transferencias que
 * salen + transferencias que entran.
 */
export async function saldosPorCuenta(): Promise<Map<string, Prisma.Decimal>> {
  const [salidas, entradas] = await Promise.all([
    prisma.movimiento.groupBy({
      by: ['cuentaId', 'tipo'],
      _sum: { importe: true },
    }),
    prisma.movimiento.groupBy({
      by: ['cuentaDestinoId'],
      where: { tipo: 'TRANSFERENCIA', cuentaDestinoId: { not: null } },
      _sum: { importe: true },
    }),
  ]);

  const saldos = new Map<string, Prisma.Decimal>();
  const acumular = (id: string, delta: Prisma.Decimal) => {
    saldos.set(id, (saldos.get(id) ?? CERO).plus(delta));
  };

  for (const fila of salidas) {
    const importe = fila._sum.importe ?? CERO;
    if (fila.tipo === 'INGRESO') acumular(fila.cuentaId, importe);
    else acumular(fila.cuentaId, importe.negated());
  }

  for (const fila of entradas) {
    if (fila.cuentaDestinoId) acumular(fila.cuentaDestinoId, fila._sum.importe ?? CERO);
  }

  return saldos;
}

export async function listarCuentas(
  opciones: { soloActivas?: boolean } = {},
): Promise<CuentaConSaldo[]> {
  const [cuentas, saldos] = await Promise.all([
    prisma.cuenta.findMany({
      where: opciones.soloActivas ? { activa: true } : {},
      orderBy: [{ orden: 'asc' }, { creadaEn: 'asc' }],
    }),
    saldosPorCuenta(),
  ]);

  return cuentas.map((cuenta) => ({
    ...cuenta,
    saldo: dinero(cuenta.saldoInicial).plus(saldos.get(cuenta.id) ?? CERO),
  }));
}

export async function obtenerCuenta(id: string): Promise<Cuenta | null> {
  return prisma.cuenta.findUnique({ where: { id } });
}

/** Suma de saldos; si se pasan tipos, solo de esos tipos de cuenta. */
export async function balanceTotal(tipos?: TipoCuenta[]): Promise<Prisma.Decimal> {
  const cuentas = await listarCuentas({ soloActivas: true });
  return cuentas
    .filter((c) => !tipos || tipos.includes(c.tipo))
    .reduce<Prisma.Decimal>((acc, c) => acc.plus(c.saldo), CERO);
}

/** Cuenta a la que van los pagos del webhook cuando `card` no encaja. */
export async function cuentaPorDefectoPago(): Promise<Cuenta | null> {
  const ajustes = await prisma.ajustes.findUnique({ where: { id: 1 } });
  if (ajustes?.cuentaDefectoPagoId) {
    const elegida = await prisma.cuenta.findUnique({
      where: { id: ajustes.cuentaDefectoPagoId },
    });
    if (elegida && elegida.activa) return elegida;
  }

  return prisma.cuenta.findFirst({
    where: { activa: true },
    orderBy: [{ esDefectoPago: 'desc' }, { orden: 'asc' }, { creadaEn: 'asc' }],
  });
}

export const ETIQUETA_TIPO_CUENTA: Record<TipoCuenta, string> = {
  CORRIENTE: 'Cuenta corriente',
  AHORRO: 'Ahorro',
  TARJETA: 'Tarjeta',
  EFECTIVO: 'Efectivo',
};
