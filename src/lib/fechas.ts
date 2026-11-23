import { TZDate } from '@date-fns/tz';
import {
  addMonths,
  differenceInCalendarMonths,
  endOfDay,
  endOfMonth,
  startOfDay,
  startOfMonth,
} from 'date-fns';

export const ZONA = 'Europe/Madrid';

/** Instante actual, interpretado en Europe/Madrid. */
export function ahora(): TZDate {
  return TZDate.tz(ZONA);
}

/** Pasa cualquier fecha a la zona de Madrid sin mover el instante. */
export function enMadrid(fecha: Date | string | number): TZDate {
  return new TZDate(new Date(fecha), ZONA);
}

/** Medianoche del dia, en Madrid, como instante UTC. */
export function inicioDelDia(fecha: Date = new Date()): Date {
  return new Date(startOfDay(enMadrid(fecha)).getTime());
}

export function finDelDia(fecha: Date = new Date()): Date {
  return new Date(endOfDay(enMadrid(fecha)).getTime());
}

export function inicioDelMes(fecha: Date = new Date()): Date {
  return new Date(startOfMonth(enMadrid(fecha)).getTime());
}

export function finDelMes(fecha: Date = new Date()): Date {
  return new Date(endOfMonth(enMadrid(fecha)).getTime());
}

/** Numero de dia del mes (1-31) en Madrid. */
export function diaDelMes(fecha: Date = new Date()): number {
  return enMadrid(fecha).getDate();
}

/** Dias que tiene el mes de esa fecha. */
export function diasDelMes(fecha: Date = new Date()): number {
  return enMadrid(finDelMes(fecha)).getDate();
}

/** Dias que quedan de mes contando hoy. Minimo 1. */
export function diasRestantesDelMes(fecha: Date = new Date()): number {
  return Math.max(1, diasDelMes(fecha) - diaDelMes(fecha) + 1);
}

/** Porcentaje de mes transcurrido (0-100), contando el dia de hoy completo. */
export function porcentajeMesTranscurrido(fecha: Date = new Date()): number {
  return (diaDelMes(fecha) / diasDelMes(fecha)) * 100;
}

/** { anio, mes } con mes 1-12, en Madrid. */
export function anioMes(fecha: Date = new Date()): { anio: number; mes: number } {
  const d = enMadrid(fecha);
  return { anio: d.getFullYear(), mes: d.getMonth() + 1 };
}

/** Rango [inicio, fin) de un mes concreto (mes 1-12). */
export function rangoMes(anio: number, mes: number): { desde: Date; hasta: Date } {
  const inicio = new TZDate(anio, mes - 1, 1, ZONA);
  return {
    desde: new Date(startOfMonth(inicio).getTime()),
    hasta: new Date(startOfMonth(addMonths(inicio, 1)).getTime()),
  };
}

/** Los ultimos `n` meses terminando en el mes de `hasta` (mas antiguo primero). */
export function ultimosMeses(n: number, hasta: Date = new Date()): { anio: number; mes: number }[] {
  const base = enMadrid(hasta);
  const meses: { anio: number; mes: number }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = addMonths(base, -i);
    meses.push({ anio: d.getFullYear(), mes: d.getMonth() + 1 });
  }
  return meses;
}

/** Meses completos que quedan hasta la fecha objetivo, incluido el mes actual. Minimo 1. */
export function mesesHasta(objetivo: Date, desde: Date = new Date()): number {
  const diff = differenceInCalendarMonths(enMadrid(objetivo), enMadrid(desde));
  return Math.max(1, diff + 1);
}

/**
 * Fecha del dia `dia` dentro del mes de `referencia`, recortada al ultimo
 * dia disponible (el 31 en febrero cae en el 28/29).
 */
export function diaDelMesSeguro(dia: number, referencia: Date = new Date()): Date {
  const { anio, mes } = anioMes(referencia);
  const tope = diasDelMes(referencia);
  const diaReal = Math.min(Math.max(1, Math.trunc(dia)), tope);
  return new Date(new TZDate(anio, mes - 1, diaReal, 12, 0, 0, ZONA).getTime());
}

/** "YYYY-MM-DD" (Madrid) para inputs de tipo date. */
export function aValorInputFecha(fecha: Date): string {
  const d = enMadrid(fecha);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/**
 * Convierte "YYYY-MM-DD" (o "DD/MM/YYYY") a un instante al mediodia de
 * Madrid: asi el dia nunca cambia por el cambio de hora.
 */
export function desdeValorInputFecha(valor: string): Date | null {
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor.trim());
  const es = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/.exec(valor.trim());

  let anio: number;
  let mes: number;
  let dia: number;

  if (iso) {
    anio = Number(iso[1]);
    mes = Number(iso[2]);
    dia = Number(iso[3]);
  } else if (es) {
    dia = Number(es[1]);
    mes = Number(es[2]);
    anio = Number(es[3]);
  } else {
    return null;
  }

  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
  const fecha = new TZDate(anio, mes - 1, dia, 12, 0, 0, ZONA);
  if (Number.isNaN(fecha.getTime())) return null;
  if (fecha.getMonth() + 1 !== mes || fecha.getDate() !== dia) return null;
  return new Date(fecha.getTime());
}
