import 'server-only';

import { Prisma } from '@prisma/client';

import { CERO, aCentimos } from '@/lib/dinero';
import { anioMes, enMadrid, inicioDelDia } from '@/lib/fechas';
import { prisma } from '@/lib/prisma';

export type GastoHormiga = {
  comercio: string;
  veces: number;
  total: Prisma.Decimal;
  media: Prisma.Decimal;
  impactoAnual: Prisma.Decimal;
  ultimo: Date;
};

export type SuscripcionDetectada = {
  comercio: string;
  importe: Prisma.Decimal;
  mesesSeguidos: number;
  impactoAnual: Prisma.Decimal;
  ultimoCobro: Date;
  categoria: string | null;
};

const DIAS_HORMIGA = 30;
const MESES_SUSCRIPCION = 6;
/** Dos cobros son "el mismo" si no se separan mas de un 5 %. */
const TOLERANCIA = 0.05;

function capitalizarComercio(texto: string): string {
  return texto
    .split(' ')
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}

/**
 * Gastos hormiga: compras de menos del umbral en el mismo comercio,
 * repetidas 4 veces o mas en los ultimos 30 dias.
 */
export async function detectarGastosHormiga(
  referencia: Date = new Date(),
): Promise<GastoHormiga[]> {
  const ajustes = await prisma.ajustes.findUnique({ where: { id: 1 } });
  const umbral = ajustes?.umbralHormiga ?? new Prisma.Decimal(10);
  const minimoVeces = ajustes?.minRepeticionesHormiga ?? 4;

  const desde = inicioDelDia(new Date(referencia.getTime() - DIAS_HORMIGA * 86_400_000));

  const movimientos = await prisma.movimiento.findMany({
    where: {
      tipo: 'GASTO',
      fecha: { gte: desde },
      importe: { lt: umbral },
      comercioNorm: { not: null },
    },
    select: { comercioNorm: true, importe: true, fecha: true },
  });

  const grupos = new Map<string, { total: Prisma.Decimal; veces: number; ultimo: Date }>();

  for (const movimiento of movimientos) {
    const clave = movimiento.comercioNorm;
    if (!clave || clave.length < 3) continue;
    const grupo = grupos.get(clave) ?? { total: CERO, veces: 0, ultimo: movimiento.fecha };
    grupo.total = grupo.total.plus(movimiento.importe);
    grupo.veces += 1;
    if (movimiento.fecha > grupo.ultimo) grupo.ultimo = movimiento.fecha;
    grupos.set(clave, grupo);
  }

  return [...grupos.entries()]
    .filter(([, grupo]) => grupo.veces >= minimoVeces)
    .map(([comercio, grupo]) => ({
      comercio: capitalizarComercio(comercio),
      veces: grupo.veces,
      total: grupo.total,
      media: aCentimos(grupo.total.dividedBy(grupo.veces)),
      impactoAnual: aCentimos(grupo.total.times(365).dividedBy(DIAS_HORMIGA)),
      ultimo: grupo.ultimo,
    }))
    .sort((a, b) => b.impactoAnual.comparedTo(a.impactoAnual));
}

/** Indice de mes continuo, para detectar meses consecutivos. */
function indiceMes(fecha: Date): number {
  const { anio, mes } = anioMes(fecha);
  return anio * 12 + (mes - 1);
}

/**
 * Suscripciones: el mismo comercio cobrando un importe parecido (±5 %) en
 * 2 o mas meses seguidos.
 */
export async function detectarSuscripciones(
  referencia: Date = new Date(),
): Promise<SuscripcionDetectada[]> {
  const base = enMadrid(referencia);
  const desde = new Date(
    Date.UTC(base.getFullYear(), base.getMonth() - MESES_SUSCRIPCION, 1, 0, 0, 0),
  );

  const movimientos = await prisma.movimiento.findMany({
    where: { tipo: 'GASTO', fecha: { gte: desde }, comercioNorm: { not: null } },
    select: {
      comercioNorm: true,
      importe: true,
      fecha: true,
      categoria: { select: { nombre: true } },
    },
    orderBy: { fecha: 'asc' },
  });

  const porComercio = new Map<string, typeof movimientos>();
  for (const movimiento of movimientos) {
    const clave = movimiento.comercioNorm;
    if (!clave || clave.length < 3) continue;
    const lista = porComercio.get(clave) ?? [];
    lista.push(movimiento);
    porComercio.set(clave, lista);
  }

  const detectadas: SuscripcionDetectada[] = [];

  for (const [comercio, lista] of porComercio) {
    // Un comercio al que vas varias veces al mes (el super, la cafeteria)
    // no es una suscripcion aunque algunos importes coincidan.
    const mesesDelComercio = new Set(lista.map((c) => indiceMes(c.fecha))).size;
    if (lista.length / Math.max(1, mesesDelComercio) > 1.5) continue;

    // Agrupa los cobros del comercio por importe parecido.
    const grupos: { referencia: Prisma.Decimal; cobros: typeof lista }[] = [];

    for (const movimiento of lista) {
      const grupo = grupos.find((g) =>
        movimiento.importe
          .minus(g.referencia)
          .abs()
          .lessThanOrEqualTo(g.referencia.times(TOLERANCIA)),
      );
      if (grupo) grupo.cobros.push(movimiento);
      else grupos.push({ referencia: movimiento.importe, cobros: [movimiento] });
    }

    for (const grupo of grupos) {
      const meses = [...new Set(grupo.cobros.map((c) => indiceMes(c.fecha)))].sort((a, b) => a - b);

      let mejorRacha = 1;
      let racha = 1;
      for (let i = 1; i < meses.length; i++) {
        racha = meses[i]! === meses[i - 1]! + 1 ? racha + 1 : 1;
        if (racha > mejorRacha) mejorRacha = racha;
      }
      if (mejorRacha < 2) continue;

      // Una suscripcion se cobra una vez al mes.
      if (grupo.cobros.length / meses.length > 1.34) continue;

      const total = grupo.cobros.reduce<Prisma.Decimal>((acc, c) => acc.plus(c.importe), CERO);
      const media = aCentimos(total.dividedBy(grupo.cobros.length));
      const ultimo = grupo.cobros.reduce((a, b) => (a.fecha > b.fecha ? a : b));

      detectadas.push({
        comercio: capitalizarComercio(comercio),
        importe: media,
        mesesSeguidos: mejorRacha,
        impactoAnual: aCentimos(media.times(12)),
        ultimoCobro: ultimo.fecha,
        categoria: ultimo.categoria?.nombre ?? null,
      });
    }
  }

  return detectadas.sort((a, b) => b.impactoAnual.comparedTo(a.impactoAnual));
}
