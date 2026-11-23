import 'server-only';

import { Prisma, type Hucha } from '@prisma/client';

import { CERO, aCentimos } from '@/lib/dinero';
import { mesesHasta } from '@/lib/fechas';
import { prisma } from '@/lib/prisma';

export type HuchaConProgreso = Hucha & {
  saldo: Prisma.Decimal;
  restante: Prisma.Decimal;
  progreso: number;
  mesesRestantes: number | null;
  aportacionSugerida: Prisma.Decimal | null;
  completada: boolean;
};

/**
 * Saldo de cada hucha: las transferencias que ENTRAN en su cuenta suman y
 * las que SALEN restan. Si la hucha no tiene cuenta asignada, todo suma.
 */
export async function saldosHuchas(): Promise<Map<string, Prisma.Decimal>> {
  const movimientos = await prisma.movimiento.findMany({
    where: { huchaId: { not: null } },
    select: {
      huchaId: true,
      importe: true,
      cuentaId: true,
      cuentaDestinoId: true,
      hucha: { select: { cuentaId: true } },
    },
  });

  const saldos = new Map<string, Prisma.Decimal>();

  for (const movimiento of movimientos) {
    if (!movimiento.huchaId) continue;
    const cuentaHucha = movimiento.hucha?.cuentaId ?? null;
    const esRetirada = cuentaHucha !== null && movimiento.cuentaId === cuentaHucha;
    const delta = esRetirada ? movimiento.importe.negated() : movimiento.importe;
    saldos.set(movimiento.huchaId, (saldos.get(movimiento.huchaId) ?? CERO).plus(delta));
  }

  return saldos;
}

export async function listarHuchas(
  opciones: { incluirArchivadas?: boolean } = {},
  referencia: Date = new Date(),
): Promise<HuchaConProgreso[]> {
  const [huchas, saldos] = await Promise.all([
    prisma.hucha.findMany({
      where: opciones.incluirArchivadas ? {} : { archivada: false },
      orderBy: [{ esPrincipal: 'desc' }, { creadaEn: 'asc' }],
    }),
    saldosHuchas(),
  ]);

  return huchas.map((hucha) => conProgreso(hucha, saldos.get(hucha.id) ?? CERO, referencia));
}

export function conProgreso(
  hucha: Hucha,
  saldo: Prisma.Decimal,
  referencia: Date = new Date(),
): HuchaConProgreso {
  const restante = Prisma.Decimal.max(CERO, hucha.importeMeta.minus(saldo));
  const progreso = hucha.importeMeta.isZero()
    ? 1
    : Math.min(1, Math.max(0, saldo.dividedBy(hucha.importeMeta).toNumber()));

  const mesesRestantes = hucha.fechaObjetivo
    ? mesesHasta(hucha.fechaObjetivo, referencia)
    : null;

  const aportacionSugerida =
    mesesRestantes && restante.greaterThan(0)
      ? aCentimos(restante.dividedBy(mesesRestantes))
      : null;

  return {
    ...hucha,
    saldo,
    restante,
    progreso,
    mesesRestantes,
    aportacionSugerida,
    completada: restante.isZero(),
  };
}

export async function obtenerHucha(id: string): Promise<HuchaConProgreso | null> {
  const hucha = await prisma.hucha.findUnique({ where: { id } });
  if (!hucha) return null;
  const saldos = await saldosHuchas();
  return conProgreso(hucha, saldos.get(id) ?? CERO);
}
