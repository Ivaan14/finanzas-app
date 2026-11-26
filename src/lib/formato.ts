import type { Prisma } from '@prisma/client';
import { enMadrid, ZONA } from '@/lib/fechas';

// useGrouping 'always': es-ES no agrupa de 4 cifras por defecto y queremos
// ver "1.250,50 €", no "1250,50 €".
const EUROS = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: 'always',
});

const EUROS_SIN_DECIMALES = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
  useGrouping: 'always',
});

const PORCENTAJE = new Intl.NumberFormat('es-ES', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const FECHA_CORTA = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: ZONA,
});

const FECHA_LARGA = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: ZONA,
});

const DIA_Y_MES = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
  timeZone: ZONA,
});

const MES_Y_ANIO = new Intl.DateTimeFormat('es-ES', {
  month: 'long',
  year: 'numeric',
  timeZone: ZONA,
});

const MES_CORTO = new Intl.DateTimeFormat('es-ES', {
  month: 'short',
  timeZone: ZONA,
});

type Importe = Prisma.Decimal | number | string;

function aNumero(valor: Importe): number {
  if (typeof valor === 'number') return valor;
  if (typeof valor === 'string') return Number(valor);
  return valor.toNumber();
}

/** 1250.5 -> "1.250,50 €" */
export function euros(valor: Importe): string {
  return EUROS.format(aNumero(valor));
}

/** 1250.5 -> "1.251 €" (para KPIs grandes) */
export function eurosRedondos(valor: Importe): string {
  return EUROS_SIN_DECIMALES.format(Math.round(aNumero(valor)));
}

/** Con signo explicito: "+1.250,50 €" / "−1.250,50 €" */
export function eurosConSigno(valor: Importe, signo: '+' | '-'): string {
  return `${signo === '+' ? '+' : '−'}${EUROS.format(Math.abs(aNumero(valor)))}`;
}

/** 0.185 -> "18,5 %" */
export function porcentaje(fraccion: number): string {
  if (!Number.isFinite(fraccion)) return '—';
  return PORCENTAJE.format(fraccion);
}

/** 18.5 -> "18,5 %" */
export function porcentajeDesdePuntos(puntos: number): string {
  if (!Number.isFinite(puntos)) return '—';
  return PORCENTAJE.format(puntos / 100);
}

/** 23/11/2026 */
export function fecha(valor: Date | string): string {
  return FECHA_CORTA.format(new Date(valor));
}

/** 23 de noviembre de 2026 */
export function fechaLarga(valor: Date | string): string {
  return FECHA_LARGA.format(new Date(valor));
}

/** 23 nov */
export function diaMes(valor: Date | string): string {
  return DIA_Y_MES.format(new Date(valor)).replace('.', '');
}

/** noviembre de 2026 */
export function mesLargo(anio: number, mes: number): string {
  return MES_Y_ANIO.format(new Date(Date.UTC(anio, mes - 1, 15, 12)));
}

/** nov */
export function mesCorto(anio: number, mes: number): string {
  return MES_CORTO.format(new Date(Date.UTC(anio, mes - 1, 15, 12))).replace('.', '');
}

/** "hoy", "ayer" o la fecha corta. */
export function fechaRelativa(valor: Date | string): string {
  const d = enMadrid(valor);
  const hoy = enMadrid(new Date());
  const mismoDia =
    d.getFullYear() === hoy.getFullYear() &&
    d.getMonth() === hoy.getMonth() &&
    d.getDate() === hoy.getDate();
  if (mismoDia) return 'hoy';

  const ayer = enMadrid(new Date(hoy.getTime() - 86_400_000));
  const esAyer =
    d.getFullYear() === ayer.getFullYear() &&
    d.getMonth() === ayer.getMonth() &&
    d.getDate() === ayer.getDate();
  if (esAyer) return 'ayer';

  return fecha(valor);
}

/** Capitaliza la primera letra (los meses en es-ES vienen en minuscula). */
export function capitalizar(texto: string): string {
  return texto.length === 0 ? texto : texto[0]!.toUpperCase() + texto.slice(1);
}
