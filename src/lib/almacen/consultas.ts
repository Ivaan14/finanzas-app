/**
 * Lecturas derivadas del documento. Funciones puras: reciben la base y
 * devuelven lo calculado, sin tocar el almacen.
 */

import { fraccion, sumar } from '@/lib/dinero';
import { finDelDia, inicioDelDia, rangoMes } from '@/lib/fechas';
import { normalizarTexto } from '@/lib/texto';

import type {
  BaseDatos,
  Categoria,
  Cuenta,
  Movimiento,
  TipoCuenta,
  TipoMovimiento,
} from './tipos';

/** Cuentas cuyo saldo cuenta como dinero disponible del dia a dia. */
export const TIPOS_LIQUIDOS: TipoCuenta[] = ['CORRIENTE', 'EFECTIVO'];

export const ETIQUETA_TIPO_CUENTA: Record<TipoCuenta, string> = {
  CORRIENTE: 'Cuenta corriente',
  AHORRO: 'Ahorro',
  TARJETA: 'Tarjeta',
  EFECTIVO: 'Efectivo',
};

export type CuentaConSaldo = Cuenta & { saldo: number };

/**
 * Saldo de cada cuenta: saldo inicial + ingresos - gastos - traspasos que
 * salen + traspasos que entran.
 */
export function saldosPorCuenta(base: BaseDatos): Map<string, number> {
  const saldos = new Map<string, number>();
  for (const cuenta of base.cuentas) saldos.set(cuenta.id, cuenta.saldoInicial);

  const acumular = (id: string | null, delta: number) => {
    if (!id) return;
    saldos.set(id, (saldos.get(id) ?? 0) + delta);
  };

  for (const movimiento of base.movimientos) {
    if (movimiento.tipo === 'INGRESO') {
      acumular(movimiento.cuentaId, movimiento.importe);
    } else if (movimiento.tipo === 'GASTO') {
      acumular(movimiento.cuentaId, -movimiento.importe);
    } else {
      acumular(movimiento.cuentaId, -movimiento.importe);
      acumular(movimiento.cuentaDestinoId, movimiento.importe);
    }
  }

  return saldos;
}

export function listarCuentas(
  base: BaseDatos,
  opciones: { soloActivas?: boolean } = {},
): CuentaConSaldo[] {
  const saldos = saldosPorCuenta(base);
  return base.cuentas
    .filter((cuenta) => !opciones.soloActivas || cuenta.activa)
    .slice()
    .sort((a, b) => a.orden - b.orden || a.creadaEn.localeCompare(b.creadaEn))
    .map((cuenta) => ({ ...cuenta, saldo: saldos.get(cuenta.id) ?? cuenta.saldoInicial }));
}

export function cuentaPorId(base: BaseDatos, id: string): Cuenta | undefined {
  return base.cuentas.find((cuenta) => cuenta.id === id);
}

/** Suma de saldos de las cuentas activas, opcionalmente por tipo. */
export function balanceTotal(base: BaseDatos, tipos?: TipoCuenta[]): number {
  return sumar(
    ...listarCuentas(base, { soloActivas: true })
      .filter((cuenta) => !tipos || tipos.includes(cuenta.tipo))
      .map((cuenta) => cuenta.saldo),
  );
}

export function listarCategorias(base: BaseDatos): Categoria[] {
  return base.categorias
    .slice()
    .sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, 'es'));
}

export function categoriaPorId(base: BaseDatos, id: string | null): Categoria | undefined {
  if (!id) return undefined;
  return base.categorias.find((categoria) => categoria.id === id);
}

export function categoriaSinCategoria(base: BaseDatos): Categoria | undefined {
  return base.categorias.find((categoria) => categoria.esSinCategoria);
}

export type FiltrosMovimientos = {
  desde?: Date;
  hasta?: Date;
  cuentaId?: string;
  categoriaId?: string;
  tipo?: TipoMovimiento;
  busqueda?: string;
};

/** Movimientos que cumplen los filtros, del mas reciente al mas antiguo. */
export function listarMovimientos(
  base: BaseDatos,
  filtros: FiltrosMovimientos = {},
): Movimiento[] {
  const desde = filtros.desde ? inicioDelDia(filtros.desde).getTime() : null;
  const hasta = filtros.hasta ? finDelDia(filtros.hasta).getTime() : null;
  const busqueda = filtros.busqueda ? normalizarTexto(filtros.busqueda) : null;

  return base.movimientos
    .filter((movimiento) => {
      const momento = new Date(movimiento.fecha).getTime();
      if (desde !== null && momento < desde) return false;
      if (hasta !== null && momento > hasta) return false;

      if (filtros.cuentaId) {
        const encaja =
          movimiento.cuentaId === filtros.cuentaId ||
          movimiento.cuentaDestinoId === filtros.cuentaId;
        if (!encaja) return false;
      }

      if (filtros.categoriaId && movimiento.categoriaId !== filtros.categoriaId) return false;
      if (filtros.tipo && movimiento.tipo !== filtros.tipo) return false;

      if (busqueda) {
        const texto = `${normalizarTexto(movimiento.concepto)} ${movimiento.comercioNorm ?? ''} ${
          movimiento.notas ? normalizarTexto(movimiento.notas) : ''
        }`;
        if (!texto.includes(busqueda)) return false;
      }

      return true;
    })
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creadoEn.localeCompare(a.creadoEn));
}

export function movimientoPorId(base: BaseDatos, id: string): Movimiento | undefined {
  return base.movimientos.find((movimiento) => movimiento.id === id);
}

export type TotalesPeriodo = {
  ingresos: number;
  gastos: number;
  neto: number;
  tasaAhorro: number | null;
};

/**
 * Totales de un periodo. Los traspasos quedan fuera: mover dinero entre
 * cuentas propias no es ingreso ni gasto.
 */
export function totalesPeriodo(base: BaseDatos, desde: Date, hasta: Date): TotalesPeriodo {
  const inicio = desde.getTime();
  const fin = hasta.getTime();
  let ingresos = 0;
  let gastos = 0;

  for (const movimiento of base.movimientos) {
    const momento = new Date(movimiento.fecha).getTime();
    if (momento < inicio || momento >= fin) continue;
    if (movimiento.tipo === 'INGRESO') ingresos += movimiento.importe;
    else if (movimiento.tipo === 'GASTO') gastos += movimiento.importe;
  }

  const neto = ingresos - gastos;
  return {
    ingresos,
    gastos,
    neto,
    tasaAhorro: ingresos === 0 ? null : neto / ingresos,
  };
}

export function totalesMes(base: BaseDatos, anio: number, mes: number): TotalesPeriodo {
  const { desde, hasta } = rangoMes(anio, mes);
  return totalesPeriodo(base, desde, hasta);
}

export type GastoPorCategoria = {
  categoriaId: string | null;
  nombre: string;
  color: string;
  icono: string;
  total: number;
};

/** Gasto agrupado por categoria en un periodo, de mayor a menor. */
export function gastosPorCategoria(
  base: BaseDatos,
  desde: Date,
  hasta: Date,
): GastoPorCategoria[] {
  const inicio = desde.getTime();
  const fin = hasta.getTime();
  const totales = new Map<string, number>();

  for (const movimiento of base.movimientos) {
    if (movimiento.tipo !== 'GASTO') continue;
    const momento = new Date(movimiento.fecha).getTime();
    if (momento < inicio || momento >= fin) continue;
    const clave = movimiento.categoriaId ?? '';
    totales.set(clave, (totales.get(clave) ?? 0) + movimiento.importe);
  }

  return [...totales.entries()]
    .map(([clave, total]) => {
      const categoria = clave ? categoriaPorId(base, clave) : undefined;
      return {
        categoriaId: clave || null,
        nombre: categoria?.nombre ?? 'Sin categoría',
        color: categoria?.color ?? '#64748b',
        icono: categoria?.icono ?? 'HelpCircle',
        total,
      };
    })
    .filter((fila) => fila.total > 0)
    .sort((a, b) => b.total - a.total);
}

/** Primera regla activa cuya palabra clave aparece en el texto. */
export function categorizarPorReglas(
  base: BaseDatos,
  texto: string,
): { categoriaId: string; nombre: string; palabraClave: string } | null {
  const plano = normalizarTexto(texto);

  const reglas = base.reglas
    .filter((regla) => regla.activa && regla.palabraClaveNorm.length > 0)
    .sort((a, b) => a.prioridad - b.prioridad || a.palabraClaveNorm.localeCompare(b.palabraClaveNorm));

  for (const regla of reglas) {
    if (!plano.includes(regla.palabraClaveNorm)) continue;
    const categoria = categoriaPorId(base, regla.categoriaId);
    if (!categoria) continue;
    return { categoriaId: categoria.id, nombre: categoria.nombre, palabraClave: regla.palabraClave };
  }

  return null;
}

export { fraccion };

/** Cuenta a la que se cargan los pagos del Atajo del iPhone. */
export function cuentaDePagos(base: BaseDatos): Cuenta | undefined {
  const elegida = base.ajustes.cuentaPagosId
    ? base.cuentas.find((cuenta) => cuenta.id === base.ajustes.cuentaPagosId && cuenta.activa)
    : undefined;
  if (elegida) return elegida;

  // Sin elegir: la primera cuenta corriente o de tarjeta que haya.
  const activas = base.cuentas.filter((cuenta) => cuenta.activa).sort((a, b) => a.orden - b.orden);
  return (
    activas.find((cuenta) => cuenta.tipo === 'CORRIENTE' || cuenta.tipo === 'TARJETA') ?? activas[0]
  );
}
