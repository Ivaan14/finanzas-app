import { Prisma } from '@prisma/client';

export type Dinero = Prisma.Decimal;

export const CERO: Dinero = new Prisma.Decimal(0);

export function dinero(valor: Prisma.Decimal.Value): Dinero {
  return new Prisma.Decimal(valor);
}

/** Redondea a 2 decimales (half-up), como una cuenta bancaria. */
export function aCentimos(valor: Prisma.Decimal.Value): Dinero {
  return new Prisma.Decimal(valor).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

export function sumar(...valores: Prisma.Decimal.Value[]): Dinero {
  return valores.reduce<Dinero>((acc, v) => acc.plus(v), CERO);
}

/**
 * Convierte importes de texto a Decimal positivo.
 * Acepta "3,40 €", "-3,40", "1.250,50", "1,250.50", "3.4", 3.4.
 * Devuelve null si no hay un numero reconocible.
 */
export function parsearImporte(entrada: string | number): Dinero | null {
  if (typeof entrada === 'number') {
    if (!Number.isFinite(entrada)) return null;
    return aCentimos(Math.abs(entrada));
  }

  let texto = entrada
    .normalize('NFKC')
    .replace(/[^\d.,\-+]/g, '')
    .trim();
  if (texto.length === 0) return null;

  const negativo = texto.startsWith('-');
  texto = texto.replace(/[-+]/g, '');

  const ultimaComa = texto.lastIndexOf(',');
  const ultimoPunto = texto.lastIndexOf('.');

  if (ultimaComa >= 0 && ultimoPunto >= 0) {
    // El separador decimal es el que aparece mas a la derecha.
    if (ultimaComa > ultimoPunto) {
      texto = texto.replace(/\./g, '').replace(',', '.');
    } else {
      texto = texto.replace(/,/g, '');
    }
  } else if (ultimaComa >= 0) {
    const decimales = texto.length - ultimaComa - 1;
    // "1,250" con 3 decimales es separador de miles; "3,40" es decimal.
    texto = decimales === 3 ? texto.replace(/,/g, '') : texto.replace(',', '.');
  } else if (ultimoPunto >= 0) {
    const decimales = texto.length - ultimoPunto - 1;
    if (decimales === 3 && texto.split('.').length === 2 && texto.indexOf('.') > 0) {
      // "1.250" -> miles solo si no hay mas puntos y la parte entera es corta
      texto = texto.replace(/\./g, '');
    }
  }

  if (!/^\d*\.?\d*$/.test(texto) || texto === '' || texto === '.') return null;

  const valor = aCentimos(texto);
  if (valor.isNaN()) return null;
  // Siempre positivo: el signo lo da el tipo de movimiento.
  void negativo;
  return valor.abs();
}

/**
 * Redondeo al euro superior: 3,40 € -> 0,60 €. Importe exacto -> 0.
 */
export function calcularRedondeo(importe: Prisma.Decimal.Value): Dinero {
  const valor = aCentimos(importe);
  const parteDecimal = valor.minus(valor.floor());
  if (parteDecimal.isZero()) return CERO;
  return aCentimos(new Prisma.Decimal(1).minus(parteDecimal));
}
