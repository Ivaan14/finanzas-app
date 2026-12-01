import { anioMes, porcentajeMesTranscurrido, rangoMes } from '@/lib/fechas';
import { categoriaPorId } from '@/lib/almacen/consultas';
import type { BaseDatos } from '@/lib/almacen/tipos';

export type AlertaRitmo = {
  categoriaId: string;
  categoria: string;
  color: string;
  icono: string;
  presupuesto: number;
  gastado: number;
  restante: number;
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
  totalPresupuestado: number;
  totalGastado: number;
};

/**
 * Compara lo gastado en cada categoria con su presupuesto. Salta alerta si
 * el % consumido supera al % de mes transcurrido mas el margen (20 puntos
 * por defecto): el dia 15 de un mes de 30, mas de un 70 % consumido.
 */
export function revisarPresupuestos(
  base: BaseDatos,
  referencia: Date = new Date(),
): ResumenPresupuestos {
  const { anio, mes } = anioMes(referencia);
  const { desde, hasta } = rangoMes(anio, mes);
  const porcentajeMes = porcentajeMesTranscurrido(referencia);
  const margen = base.ajustes.margenAlertaRitmo;

  const gastado = new Map<string, number>();
  for (const movimiento of base.movimientos) {
    if (movimiento.tipo !== 'GASTO' || !movimiento.categoriaId) continue;
    const momento = new Date(movimiento.fecha).getTime();
    if (momento < desde.getTime() || momento >= hasta.getTime()) continue;
    gastado.set(
      movimiento.categoriaId,
      (gastado.get(movimiento.categoriaId) ?? 0) + movimiento.importe,
    );
  }

  const todos = base.presupuestos
    .filter((presupuesto) => presupuesto.activo)
    .map((presupuesto): AlertaRitmo | null => {
      const categoria = categoriaPorId(base, presupuesto.categoriaId);
      if (!categoria) return null;

      const consumido = gastado.get(presupuesto.categoriaId) ?? 0;
      const porcentajeGastado =
        presupuesto.importeMensual === 0 ? 0 : (consumido / presupuesto.importeMensual) * 100;

      return {
        categoriaId: presupuesto.categoriaId,
        categoria: categoria.nombre,
        color: categoria.color,
        icono: categoria.icono,
        presupuesto: presupuesto.importeMensual,
        gastado: consumido,
        restante: Math.max(0, presupuesto.importeMensual - consumido),
        porcentajeGastado,
        porcentajeMes,
        excedido: consumido > presupuesto.importeMensual,
        desvio: porcentajeGastado - porcentajeMes,
      };
    })
    .filter((fila): fila is AlertaRitmo => fila !== null)
    .sort((a, b) => b.desvio - a.desvio);

  return {
    alertas: todos.filter((fila) => fila.porcentajeGastado > porcentajeMes + margen),
    todos,
    porcentajeMes,
    totalPresupuestado: todos.reduce((acc, fila) => acc + fila.presupuesto, 0),
    totalGastado: todos.reduce((acc, fila) => acc + fila.gastado, 0),
  };
}
