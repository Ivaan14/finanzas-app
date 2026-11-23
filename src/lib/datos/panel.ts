import 'server-only';

import { Prisma } from '@prisma/client';

import { balanceTotal } from '@/lib/datos/cuentas';
import { gastosPorCategoria, totalesMes } from '@/lib/datos/movimientos';
import { CERO } from '@/lib/dinero';
import { anioMes, rangoMes, ultimosMeses } from '@/lib/fechas';
import { mesCorto } from '@/lib/formato';
import { revisarPresupuestos, type ResumenPresupuestos } from '@/lib/motor/alertas';
import { calcularGastoDiarioSeguro, type GastoDiarioSeguro } from '@/lib/motor/gasto-diario';
import {
  detectarGastosHormiga,
  detectarSuscripciones,
  type GastoHormiga,
  type SuscripcionDetectada,
} from '@/lib/motor/patrones';

export type MesEvolucion = {
  etiqueta: string;
  ingresos: number;
  gastos: number;
  ahorro: number;
};

export type DatosPanel = {
  balance: Prisma.Decimal;
  ingresos: Prisma.Decimal;
  gastos: Prisma.Decimal;
  tasaAhorro: number | null;
  gastoDiario: GastoDiarioSeguro;
  evolucion: MesEvolucion[];
  categorias: { nombre: string; color: string; icono: string; total: number }[];
  totalCategorias: Prisma.Decimal;
  presupuestos: ResumenPresupuestos;
  hormiga: GastoHormiga[];
  suscripciones: SuscripcionDetectada[];
  hayDatos: boolean;
};

export async function datosPanel(referencia: Date = new Date()): Promise<DatosPanel> {
  const { anio, mes } = anioMes(referencia);
  const { desde, hasta } = rangoMes(anio, mes);

  const meses = ultimosMeses(6, referencia);

  const [balance, totales, gastoDiario, categorias, presupuestos, hormiga, suscripciones, evolucionBruta] =
    await Promise.all([
      balanceTotal(),
      totalesMes(anio, mes),
      calcularGastoDiarioSeguro(referencia),
      gastosPorCategoria(desde, hasta),
      revisarPresupuestos(referencia),
      detectarGastosHormiga(referencia),
      detectarSuscripciones(referencia),
      Promise.all(meses.map((m) => totalesMes(m.anio, m.mes))),
    ]);

  const evolucion: MesEvolucion[] = meses.map((m, indice) => {
    const totalesMes = evolucionBruta[indice]!;
    return {
      etiqueta: mesCorto(m.anio, m.mes),
      ingresos: totalesMes.ingresos.toNumber(),
      gastos: totalesMes.gastos.toNumber(),
      ahorro: totalesMes.neto.toNumber(),
    };
  });

  const totalCategorias = categorias.reduce<Prisma.Decimal>((acc, c) => acc.plus(c.total), CERO);

  return {
    balance,
    ingresos: totales.ingresos,
    gastos: totales.gastos,
    tasaAhorro: totales.tasaAhorro,
    gastoDiario,
    evolucion,
    categorias: categorias.map((c) => ({
      nombre: c.nombre,
      color: c.color,
      icono: c.icono,
      total: c.total.toNumber(),
    })),
    totalCategorias,
    presupuestos,
    hormiga,
    suscripciones,
    hayDatos: evolucion.some((m) => m.ingresos > 0 || m.gastos > 0) || !balance.isZero(),
  };
}
