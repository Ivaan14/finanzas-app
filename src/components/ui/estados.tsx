import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';

import { cx } from '@/components/ui/estilos';

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-2 py-12 text-[var(--color-texto-suave)]"
    >
      <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
      <span className="text-sm">{texto}</span>
    </div>
  );
}

/** Rectangulos grises mientras llega el contenido. */
export function Esqueleto({ className }: { className?: string }) {
  return <div className={cx('animate-pulse rounded-lg bg-[var(--color-panel-suave)]', className)} />;
}

export function EstadoVacio({
  titulo,
  descripcion,
  accion,
  icono,
}: {
  titulo: string;
  descripcion?: string;
  accion?: React.ReactNode;
  icono?: React.ReactNode;
}) {
  return (
    <div className="tarjeta flex flex-col items-center gap-2 px-6 py-10 text-center">
      <div className="mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-panel-suave)] text-[var(--color-texto-suave)]">
        {icono ?? <Inbox className="h-5 w-5" aria-hidden />}
      </div>
      <p className="font-semibold">{titulo}</p>
      {descripcion ? (
        <p className="max-w-xs text-sm text-[var(--color-texto-suave)]">{descripcion}</p>
      ) : null}
      {accion ? <div className="mt-3">{accion}</div> : null}
    </div>
  );
}

export function EstadoError({
  titulo = 'Algo ha fallado',
  descripcion,
  accion,
}: {
  titulo?: string;
  descripcion?: string;
  accion?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-[var(--color-error-borde)] bg-[var(--color-error-fondo)] px-6 py-8 text-center">
      <AlertTriangle className="h-5 w-5 text-[var(--color-gasto)]" aria-hidden />
      <p className="font-semibold text-[var(--color-error-texto)]">{titulo}</p>
      {descripcion ? <p className="max-w-xs text-sm text-[var(--color-error-texto)]">{descripcion}</p> : null}
      {accion ? <div className="mt-3">{accion}</div> : null}
    </div>
  );
}

export function MensajeError({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-xl bg-[var(--color-error-fondo)] px-3.5 py-2.5 text-sm text-[var(--color-error-texto)]">
      {children}
    </p>
  );
}

export function MensajeExito({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="rounded-xl bg-[var(--color-exito-fondo)] px-3.5 py-2.5 text-sm text-[var(--color-exito-texto)]">
      {children}
    </p>
  );
}
