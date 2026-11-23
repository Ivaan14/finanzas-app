/** Minusculas, sin tildes ni diacriticos, espacios colapsados. */
export function normalizarTexto(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normaliza el nombre de un comercio para agrupar gastos hormiga y
 * suscripciones: quita numeros de tienda, codigos y sufijos de pago.
 */
export function normalizarComercio(valor: string): string {
  return normalizarTexto(valor)
    .replace(/\b(sa|sl|slu|sau|inc|ltd|bv|gmbh)\b/g, '')
    .replace(/\b(compra|pago|recibo|tarjeta|tpv|contactless|online)\b/g, '')
    .replace(/[*#]/g, ' ')
    .replace(/\b\d{2,}\b/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Compara sin tildes ni mayusculas: ¿`texto` contiene `aguja`? */
export function contieneNormalizado(texto: string, aguja: string): boolean {
  const a = normalizarTexto(aguja);
  if (a.length === 0) return false;
  return normalizarTexto(texto).includes(a);
}
