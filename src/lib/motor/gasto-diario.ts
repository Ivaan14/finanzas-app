import 'server-only';

import { Prisma } from '@prisma/client';

import { TIPOS_LIQUIDOS, listarCuentas } from '@/lib/datos/cuentas';
import { CERO, aCentimos } from '@/lib/dinero';
import { anioMes, diaDelMes, diasRestantesDelMes, inicioDelMes, rangoMes } from '@/lib/fechas';
import { prisma } from '@/lib/prisma';
import { normalizarTexto } from '@/lib/texto';

export type GastoDiarioSeguro = {
  importeDiario: Prisma.Decimal;
  enNumerosRojos: boolean;
  disponible: Prisma.Decimal;
  saldoLiquido: Prisma.Decimal;
  recurrentesPendientes: Prisma.Decimal;
  ahorroPendiente: Prisma.Decimal;
  diasRestantes: number;
  detalleRecurrentes: { nombre: string; importe: Prisma.Decimal; dia: number }[];
};

/**
 * Gasto diario seguro = (saldo liquido - recurrentes que faltan por pagar
 * este mes - ahorro que falta para la meta del mes) / dias que quedan de mes,
 * contando hoy. Si sale negativo se muestra 0 y se avisa.
 *
 * "Liquido" = cuentas corrientes y efectivo. El ahorro y las tarjetas no
 * cuentan como dinero gastable del dia a dia.
 */
export async function calcularGastoDiarioSeguro(
  referencia: Date = new Date(),
): Promise<GastoDiarioSeguro> {
  const { anio, mes } = anioMes(referencia);
  const { desde, hasta } = rangoMes(anio, mes);
  const hoy = diaDelMes(referencia);
  const diasRestantes = diasRestantesDelMes(referencia);

  const [cuentas, recurrentes, movimientosMes, objetivo, aportaciones] = await Promise.all([
    listarCuentas({ soloActivas: true }),
    prisma.gastoRecurrente.findMany({ where: { activo: true, tipo: 'GASTO' } }),
    prisma.movimiento.findMany({
      where: { fecha: { gte: desde, lt: hasta }, tipo: 'GASTO' },
      select: { concepto: true, importe: true },
    }),
    prisma.objetivoAhorroMensual.findUnique({ where: { anio_mes: { anio, mes } } }),
    prisma.movimiento.aggregate({
      where: {
        fecha: { gte: desde, lt: hasta },
        tipo: 'TRANSFERENCIA',
        huchaId: { not: null },
      },
      _sum: { importe: true },
    }),
  ]);

  const saldoLiquido = cuentas
    .filter((c) => TIPOS_LIQUIDOS.includes(c.tipo))
    .reduce<Prisma.Decimal>((acc, c) => acc.plus(c.saldo), CERO);

  // Un recurrente esta pendiente si su dia aun no ha pasado y no hay ya un
  // gasto del mes con ese nombre y un importe parecido (±10 %).
  const detalleRecurrentes: GastoDiarioSeguro['detalleRecurrentes'] = [];
  let recurrentesPendientes = CERO;

  for (const recurrente of recurrentes) {
    const nombreNorm = normalizarTexto(recurrente.nombre);
    const yaPagado = movimientosMes.some((movimiento) => {
      if (!normalizarTexto(movimiento.concepto).includes(nombreNorm)) return false;
      const diferencia = movimiento.importe.minus(recurrente.importe).abs();
      return diferencia.lessThanOrEqualTo(recurrente.importe.times('0.10'));
    });
    if (yaPagado) continue;
    if (recurrente.diaDelMes < hoy) continue;

    recurrentesPendientes = recurrentesPendientes.plus(recurrente.importe);
    detalleRecurrentes.push({
      nombre: recurrente.nombre,
      importe: recurrente.importe,
      dia: recurrente.diaDelMes,
    });
  }

  detalleRecurrentes.sort((a, b) => a.dia - b.dia);

  const metaMes = objetivo?.importe ?? CERO;
  const yaAhorrado = aportaciones._sum.importe ?? CERO;
  const ahorroPendiente = Prisma.Decimal.max(CERO, metaMes.minus(yaAhorrado));

  const disponible = saldoLiquido.minus(recurrentesPendientes).minus(ahorroPendiente);
  const enNumerosRojos = disponible.lessThan(0);
  const importeDiario = enNumerosRojos
    ? CERO
    : aCentimos(disponible.dividedBy(diasRestantes));

  return {
    importeDiario,
    enNumerosRojos,
    disponible,
    saldoLiquido,
    recurrentesPendientes,
    ahorroPendiente,
    diasRestantes,
    detalleRecurrentes,
  };
}

/** Primer dia del mes actual, util para consultas del resto del motor. */
export function inicioMesActual(referencia: Date = new Date()): Date {
  return inicioDelMes(referencia);
}
