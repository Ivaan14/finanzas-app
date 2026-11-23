import 'server-only';

import { Prisma } from '@prisma/client';

import { CERO } from '@/lib/dinero';
import { anioMes, porcentajeMesTranscurrido, rangoMes } from '@/lib/fechas';
import { prisma } from '@/lib/prisma';

export type AlertaRitmo = {
  categoriaId: string;
  categoria: string;
  color: string;
  icono: string;
  presupuesto: Prisma.Decimal;
  gastado: Prisma.Decimal;
  restante: Prisma.Decimal;
  porcentajeGastado: number;
  porcentajeMes: number;
  excedido: boolean;
  /** Puntos por encima del ritmo normal del mes. */
  desvio: number;
};

export type ResumenPresupuestos = {
  alertas: AlertaRitmo[];
  todos: AlertaRitmo[];
  porcentajeMes: number;
  totalPresupuestado: Prisma.Decimal;
  totalGastado: Prisma.Decimal;
};

/**
 * Compara lo gastado en cada categoria con su presupuesto. Salta alerta si
 * el % consumido supera al % de mes transcurrido mas el margen (20 puntos
 * por defecto): el dia 15 de un mes de 30, mas de un 70 % consumido.
 */
export async function revisarPresupuestos(
  referencia: Date = new Date(),
): Promise<ResumenPresupuestos> {
  const { anio, mes } = anioMes(referencia);
  const { desde, hasta } = rangoMes(anio, mes);
  const porcentajeMes = porcentajeMesTranscurrido(referencia);

  const [presupuestos, ajustes, gastos] = await Promise.all([
    prisma.presupuesto.findMany({
      where: { activo: true },
      include: { categoria: { select: { id: true, nombre: true, color: true, icono: true } } },
    }),
    prisma.ajustes.findUnique({ where: { id: 1 } }),
    prisma.movimiento.groupBy({
      by: ['categoriaId'],
      where: { tipo: 'GASTO', fecha: { gte: desde, lt: hasta } },
      _sum: { importe: true },
    }),
  ]);

  const margen = ajustes?.margenAlertaRitmo ?? 20;
  const gastadoPorCategoria = new Map(
    gastos.map((g) => [g.categoriaId ?? '', g._sum.importe ?? CERO]),
  );

  const todos = presupuestos
    .map((presupuesto): AlertaRitmo => {
      const gastado = gastadoPorCategoria.get(presupuesto.categoriaId) ?? CERO;
      const porcentajeGastado = presupuesto.importeMensual.isZero()
        ? 0
        : gastado.dividedBy(presupuesto.importeMensual).times(100).toNumber();

      return {
        categoriaId: presupuesto.categoriaId,
        categoria: presupuesto.categoria.nombre,
        color: presupuesto.categoria.color,
        icono: presupuesto.categoria.icono,
        presupuesto: presupuesto.importeMensual,
        gastado,
        restante: Prisma.Decimal.max(CERO, presupuesto.importeMensual.minus(gastado)),
        porcentajeGastado,
        porcentajeMes,
        excedido: gastado.greaterThan(presupuesto.importeMensual),
        desvio: porcentajeGastado - porcentajeMes,
      };
    })
    .sort((a, b) => b.desvio - a.desvio);

  return {
    alertas: todos.filter((p) => p.porcentajeGastado > porcentajeMes + margen),
    todos,
    porcentajeMes,
    totalPresupuestado: todos.reduce<Prisma.Decimal>((acc, p) => acc.plus(p.presupuesto), CERO),
    totalGastado: todos.reduce<Prisma.Decimal>((acc, p) => acc.plus(p.gastado), CERO),
  };
}
