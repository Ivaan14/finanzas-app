import { cx } from '@/components/ui/estilos';

export function Tarjeta({
  className,
  children,
  ...resto
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx('tarjeta p-4', className)} {...resto}>
      {children}
    </div>
  );
}

export function TituloSeccion({
  children,
  accion,
}: {
  children: React.ReactNode;
  accion?: React.ReactNode;
}) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-3 px-1">
      <h2 className="text-[13px] font-semibold uppercase tracking-wide text-[var(--color-texto-suave)]">
        {children}
      </h2>
      {accion}
    </div>
  );
}
