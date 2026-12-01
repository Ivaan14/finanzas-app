/**
 * Aritmetica de dinero en centimos enteros. Nada de coma flotante en el
 * camino del dinero: 3,40 € son 340, y 340 + 60 = 400 exacto.
 */

/** Euros (numero) -> centimos enteros. */
export function aCentimos(euros: number): number {
  return Math.round(euros * 100);
}

/** Centimos -> euros, para formatear o pintar graficos. */
export function aEuros(centimos: number): number {
  return centimos / 100;
}

export function sumar(...valores: number[]): number {
  return valores.reduce((acc, v) => acc + v, 0);
}

/** Division con redondeo al centimo mas cercano. */
export function repartir(centimos: number, partes: number): number {
  if (partes <= 0) return 0;
  return Math.round(centimos / partes);
}

/**
 * Convierte importes escritos a centimos positivos.
 * Acepta "3,40 €", "-3,40", "1.250,50", "1,250.50", "3.4" y numeros.
 * Devuelve null si no hay un numero reconocible.
 */
export function parsearImporte(entrada: string | number): number | null {
  if (typeof entrada === 'number') {
    if (!Number.isFinite(entrada)) return null;
    return Math.abs(aCentimos(entrada));
  }

  let texto = entrada
    .normalize('NFKC')
    .replace(/[^\d.,\-+]/g, '')
    .trim();
  if (texto.length === 0) return null;

  texto = texto.replace(/[-+]/g, '');

  const ultimaComa = texto.lastIndexOf(',');
  const ultimoPunto = texto.lastIndexOf('.');

  if (ultimaComa >= 0 && ultimoPunto >= 0) {
    // El separador decimal es el que aparece mas a la derecha.
    texto =
      ultimaComa > ultimoPunto
        ? texto.replace(/\./g, '').replace(',', '.')
        : texto.replace(/,/g, '');
  } else if (ultimaComa >= 0) {
    const decimales = texto.length - ultimaComa - 1;
    // "1,250" con 3 decimales es separador de miles; "3,40" es decimal.
    texto = decimales === 3 ? texto.replace(/,/g, '') : texto.replace(',', '.');
  } else if (ultimoPunto >= 0) {
    const decimales = texto.length - ultimoPunto - 1;
    if (decimales === 3 && texto.split('.').length === 2) {
      texto = texto.replace(/\./g, '');
    }
  }

  if (!/^\d*\.?\d*$/.test(texto) || texto === '' || texto === '.') return null;

  const valor = Number(texto);
  if (!Number.isFinite(valor)) return null;
  return Math.abs(aCentimos(valor));
}

/** "3,40" a partir de 340 centimos, para rellenar formularios. */
export function aTextoImporte(centimos: number): string {
  return (centimos / 100).toFixed(2).replace('.', ',');
}

/** Redondeo al euro superior: 340 -> 60. Importe exacto -> 0. */
export function calcularRedondeo(centimos: number): number {
  const resto = centimos % 100;
  return resto === 0 ? 0 : 100 - resto;
}

/** Fraccion 0-1 protegida contra division por cero. */
export function fraccion(parte: number, total: number): number {
  if (total === 0) return 0;
  return parte / total;
}
