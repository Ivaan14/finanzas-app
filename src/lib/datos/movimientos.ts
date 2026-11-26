import 'server-only';

import { createHash } from 'node:crypto';
import { Prisma, type OrigenMovimiento, type TipoMovimiento } from '@prisma/client';

import { CERO } from '@/lib/dinero';
import { finDelDia, inicioDelDia, rangoMes } from '@/lib/fechas';
import { prisma } from '@/lib/prisma';
import { normalizarTexto } from '@/lib/texto';

export const INCLUIR_RELACIONES = {
  cuenta: { select: { id: true, nombre: true, color: true, tipo: true } },
  cuentaDestino: { select: { id: true, nombre: true, color: true } },
  categoria: { select: { id: true, nombre: true, color: true, icono: true } },
  hucha: { select: { id: true, nombre: true } },
} satisfies Prisma.MovimientoInclude;

export type MovimientoCompleto = Prisma.MovimientoGetPayload<{
  include: typeof INCLUIR_RELACIONES;
}>;

export type FiltrosMovimientos = {
  desde?: Date;
  hasta?: Date;
  cuentaId?: string;
  categoriaId?: string;
  tipo?: TipoMovimiento;
  busqueda?: string;
  origen?: OrigenMovimiento;
  soloDemo?: boolean;
};

/** Hash para detectar duplicados al importar: fecha + importe + concepto. */
export function hashMovimiento(fecha: Date, importe: Prisma.Decimal.Value, concepto: string): string {
  const dia = inicioDelDia(fecha).toISOString().slice(0, 10);
  const valor = new Prisma.Decimal(importe).toFixed(2);
  return createHash('sha256')
    .update(`${dia}|${valor}|${normalizarTexto(concepto)}`)
    .digest('hex')
    .slice(0, 32);
}

export function condicionesMovimientos(filtros: FiltrosMovimientos): Prisma.MovimientoWhereInput {
  const where: Prisma.MovimientoWhereInput = {};

  if (filtros.desde || filtros.hasta) {
    where.fecha = {
      ...(filtros.desde ? { gte: inicioDelDia(filtros.desde) } : {}),
      ...(filtros.hasta ? { lte: finDelDia(filtros.hasta) } : {}),
    };
  }

  if (filtros.cuentaId) {
    where.OR = [{ cuentaId: filtros.cuentaId }, { cuentaDestinoId: filtros.cuentaId }];
  }
  if (filtros.categoriaId) where.categoriaId = filtros.categoriaId;
  if (filtros.tipo) where.tipo = filtros.tipo;
  if (filtros.origen) where.origen = filtros.origen;
  if (filtros.soloDemo) where.esDemo = true;

  if (filtros.busqueda && filtros.busqueda.trim().length > 0) {
    const texto = filtros.busqueda.trim();
    where.AND = [
      {
        OR: [
          { concepto: { contains: texto, mode: 'insensitive' } },
          { notas: { contains: texto, mode: 'insensitive' } },
          { comercioNorm: { contains: normalizarTexto(texto) } },
        ],
      },
    ];
  }

  return where;
}

export async function listarMovimientos(
  filtros: FiltrosMovimientos = {},
  paginacion: { pagina?: number; porPagina?: number } = {},
): Promise<{ movimientos: MovimientoCompleto[]; total: number; paginas: number }> {
  const porPagina = paginacion.porPagina ?? 50;
  const pagina = Math.max(1, paginacion.pagina ?? 1);
  const where = condicionesMovimientos(filtros);

  const [movimientos, total] = await Promise.all([
    prisma.movimiento.findMany({
      where,
      include: INCLUIR_RELACIONES,
      orderBy: [{ fecha: 'desc' }, { creadoEn: 'desc' }],
      skip: (pagina - 1) * porPagina,
      take: porPagina,
    }),
    prisma.movimiento.count({ where }),
  ]);

  return { movimientos, total, paginas: Math.max(1, Math.ceil(total / porPagina)) };
}

export async function obtenerMovimiento(id: string): Promise<MovimientoCompleto | null> {
  return prisma.movimiento.findUnique({ where: { id }, include: INCLUIR_RELACIONES });
}

export type TotalesPeriodo = {
  ingresos: Prisma.Decimal;
  gastos: Prisma.Decimal;
  neto: Prisma.Decimal;
  tasaAhorro: number | null;
};

/**
 * Totales de un periodo. Las transferencias quedan fuera: mover dinero entre
 * cuentas propias no es ingreso ni gasto.
 */
export async function totalesPeriodo(desde: Date, hasta: Date): Promise<TotalesPeriodo> {
  const filas = await prisma.movimiento.groupBy({
    by: ['tipo'],
    where: { fecha: { gte: desde, lt: hasta }, tipo: { in: ['INGRESO', 'GASTO'] } },
    _sum: { importe: true },
  });

  const ingresos = filas.find((f) => f.tipo === 'INGRESO')?._sum.importe ?? CERO;
  const gastos = filas.find((f) => f.tipo === 'GASTO')?._sum.importe ?? CERO;
  const neto = ingresos.minus(gastos);

  return {
    ingresos,
    gastos,
    neto,
    tasaAhorro: ingresos.isZero() ? null : neto.dividedBy(ingresos).toNumber(),
  };
}

export async function totalesMes(anio: number, mes: number): Promise<TotalesPeriodo> {
  const { desde, hasta } = rangoMes(anio, mes);
  return totalesPeriodo(desde, hasta);
}

export type GastoPorCategoria = {
  categoriaId: string | null;
  nombre: string;
  color: string;
  icono: string;
  total: Prisma.Decimal;
};

/** Gasto agrupado por categoria en un periodo, de mayor a menor. */
export async function gastosPorCategoria(
  desde: Date,
  hasta: Date,
): Promise<GastoPorCategoria[]> {
  const [filas, categorias] = await Promise.all([
    prisma.movimiento.groupBy({
      by: ['categoriaId'],
      where: { tipo: 'GASTO', fecha: { gte: desde, lt: hasta } },
      _sum: { importe: true },
    }),
    prisma.categoria.findMany({ select: { id: true, nombre: true, color: true, icono: true } }),
  ]);

  const porId = new Map(categorias.map((c) => [c.id, c]));

  return filas
    .map((fila) => {
      const categoria = fila.categoriaId ? porId.get(fila.categoriaId) : undefined;
      return {
        categoriaId: fila.categoriaId,
        nombre: categoria?.nombre ?? 'Sin categoría',
        color: categoria?.color ?? '#94a3b8',
        icono: categoria?.icono ?? 'HelpCircle',
        total: fila._sum.importe ?? CERO,
      };
    })
    .filter((f) => !f.total.isZero())
    .sort((a, b) => b.total.comparedTo(a.total));
}
