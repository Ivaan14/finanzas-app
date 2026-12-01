import { repartir } from '@/lib/dinero';
import { anioMes, diaDelMes, diasRestantesDelMes, rangoMes } from '@/lib/fechas';
import { TIPOS_LIQUIDOS, listarCuentas } from '@/lib/almacen/consultas';
import type { BaseDatos } from '@/lib/almacen/tipos';
import { normalizarTexto } from '@/lib/texto';

export type GastoDiarioSeguro = {
  /** Centimos al dia. */
  importeDiario: number;
  enNumerosRojos: boolean;
  disponible: number;
  saldoLiquido: number;
  recurrentesPendientes: number;
  ahorroPendiente: number;
  diasRestantes: number;
  detalleRecurrentes: { nombre: string; importe: number; dia: number }[];
};

/**
 * Gasto diario seguro = (saldo liquido − recibos que faltan por pagar este
 * mes − ahorro que falta para la meta del mes) ÷ dias que quedan de mes,
 * contando hoy. Si sale negativo se muestra 0 y se avisa.
 *
 * "Liquido" = cuentas corrientes y efectivo. El ahorro y las tarjetas no
 * son dinero gastable del dia a dia.
 */
export function calcularGastoDiarioSeguro(
  base: BaseDatos,
  referencia: Date = new Date(),
): GastoDiarioSeguro {
  const { anio, mes } = anioMes(referencia);
  const { desde, hasta } = rangoMes(anio, mes);
  const hoy = diaDelMes(referencia);
  const diasRestantes = diasRestantesDelMes(referencia);

  const saldoLiquido = listarCuentas(base, { soloActivas: true })
    .filter((cuenta) => TIPOS_LIQUIDOS.includes(cuenta.tipo))
    .reduce((acc, cuenta) => acc + cuenta.saldo, 0);

  const gastosDelMes = base.movimientos.filter((movimiento) => {
    if (movimiento.tipo !== 'GASTO') return false;
    const momento = new Date(movimiento.fecha).getTime();
    return momento >= desde.getTime() && momento < hasta.getTime();
  });

  // Un recurrente esta pendiente si su dia aun no ha pasado y no hay ya un
  // gasto del mes con ese nombre y un importe parecido (±10 %).
  const detalleRecurrentes: GastoDiarioSeguro['detalleRecurrentes'] = [];
  let recurrentesPendientes = 0;

  for (const recurrente of base.recurrentes) {
    if (!recurrente.activo || recurrente.tipo !== 'GASTO') continue;

    const nombreNorm = normalizarTexto(recurrente.nombre);
    const yaPagado = gastosDelMes.some((movimiento) => {
      if (!normalizarTexto(movimiento.concepto).includes(nombreNorm)) return false;
      return Math.abs(movimiento.importe - recurrente.importe) <= recurrente.importe * 0.1;
    });

    if (yaPagado || recurrente.diaDelMes < hoy) continue;

    recurrentesPendientes += recurrente.importe;
    detalleRecurrentes.push({
      nombre: recurrente.nombre,
      importe: recurrente.importe,
      dia: recurrente.diaDelMes,
    });
  }

  detalleRecurrentes.sort((a, b) => a.dia - b.dia);

  const objetivo = base.objetivos.find((o) => o.anio === anio && o.mes === mes);
  const metaMes = objetivo?.importe ?? 0;

  const yaAhorrado = base.movimientos
    .filter((movimiento) => {
      if (movimiento.tipo !== 'TRANSFERENCIA' || !movimiento.huchaId) return false;
      const momento = new Date(movimiento.fecha).getTime();
      return momento >= desde.getTime() && momento < hasta.getTime();
    })
    .reduce((acc, movimiento) => acc + movimiento.importe, 0);

  const ahorroPendiente = Math.max(0, metaMes - yaAhorrado);
  const disponible = saldoLiquido - recurrentesPendientes - ahorroPendiente;
  const enNumerosRojos = disponible < 0;

  return {
    importeDiario: enNumerosRojos ? 0 : repartir(disponible, diasRestantes),
    enNumerosRojos,
    disponible,
    saldoLiquido,
    recurrentesPendientes,
    ahorroPendiente,
    diasRestantes,
    detalleRecurrentes,
  };
}
