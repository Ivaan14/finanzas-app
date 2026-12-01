import { cx } from '@/components/ui/estilos';

export function Kpi({
  etiqueta,
  valor,
  detalle,
  acento,
  className,
  icono,
}: {
  etiqueta: string;
  valor: string;
  detalle?: string;
  acento?: 'ingreso' | 'gasto' | 'ahorro' | 'aviso';
  className?: string;
  icono?: React.ReactNode;
}) {
  const color =
    acento === 'ingreso'
      ? 'text-[var(--color-ingreso)]'
      : acento === 'gasto'
        ? 'text-[var(--color-gasto)]'
        : acento === 'ahorro'
          ? 'text-[var(--color-ahorro)]'
          : acento === 'aviso'
            ? 'text-[var(--color-aviso)]'
            : '';

  return (
    <div className={cx('tarjeta p-3.5', className)}>
      <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-[var(--color-texto-suave)]">
        {icono}
        {etiqueta}
      </p>
      <p className={cx('cifras mt-1 text-[19px] font-bold leading-tight', color)}>{valor}</p>
      {detalle ? (
        <p className="mt-0.5 text-[11px] text-[var(--color-texto-suave)]">{detalle}</p>
      ) : null}
    </div>
  );
}
