import { cx } from '@/components/ui/estilos';

export function BarraProgreso({
  valor,
  color,
  alto = 'h-2.5',
  etiqueta,
}: {
  /** Entre 0 y 1. */
  valor: number;
  color?: string;
  alto?: string;
  etiqueta?: string;
}) {
  const porcentaje = Math.min(100, Math.max(0, valor * 100));

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(porcentaje)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={etiqueta}
      className={cx('w-full overflow-hidden rounded-full bg-[var(--color-panel-suave)]', alto)}
    >
      <div
        className="h-full rounded-full transition-[width] duration-500"
        style={{ width: `${porcentaje}%`, backgroundColor: color ?? 'var(--color-marca)' }}
      />
    </div>
  );
}
