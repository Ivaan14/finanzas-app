/** Une clases condicionales sin dependencias externas. */
export function cx(...clases: (string | false | null | undefined)[]): string {
  return clases.filter(Boolean).join(' ');
}

export const BOTON_BASE =
  'inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold ' +
  'transition-colors disabled:cursor-not-allowed disabled:opacity-50 select-none';

export const BOTON_VARIANTE = {
  principal: 'bg-[var(--color-marca)] text-white hover:bg-[var(--color-marca-fuerte)] active:bg-[var(--color-marca-fuerte)]',
  secundario:
    'bg-[var(--color-panel)] text-[var(--color-texto)] border border-[var(--color-borde)] hover:bg-[var(--color-panel-suave)]',
  suave: 'bg-[var(--color-marca-suave)] text-[var(--color-marca)] hover:opacity-85',
  peligro: 'bg-[var(--color-gasto)] text-white hover:opacity-90',
  fantasma: 'text-[var(--color-texto-suave)] hover:bg-[var(--color-panel-suave)]',
} as const;

export const BOTON_TAMANO = {
  sm: 'h-9 px-3 text-[13px]',
  md: 'h-11 px-4',
  lg: 'h-12 px-5 text-base w-full',
  icono: 'h-10 w-10',
} as const;

export const CAMPO =
  'w-full rounded-xl border border-[var(--color-borde)] bg-[var(--color-panel)] px-3.5 py-2.5 ' +
  'text-[15px] text-[var(--color-texto)] placeholder:text-[var(--color-texto-suave)] ' +
  'focus:border-[var(--color-marca)] focus:outline-none focus:ring-2 focus:ring-[var(--color-marca-suave)] ' +
  'disabled:bg-[var(--color-panel-suave)]';

export const ETIQUETA = 'block text-[13px] font-medium text-[var(--color-texto-suave)] mb-1.5';
