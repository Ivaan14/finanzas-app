import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';

export function Cabecera({
  titulo,
  subtitulo,
  volverA,
  accion,
}: {
  titulo: string;
  subtitulo?: string;
  volverA?: string;
  accion?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--color-borde)] bg-[var(--color-lienzo)]/95 px-4 pb-3 pt-4 backdrop-blur-sm">
      <div className="flex items-center gap-2">
        {volverA ? (
          <Link
            href={volverA}
            aria-label="Volver"
            className="-ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--color-texto-suave)] hover:bg-[var(--color-panel-suave)]"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </Link>
        ) : null}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[21px] font-bold leading-tight tracking-tight">{titulo}</h1>
          {subtitulo ? (
            <p className="mt-0.5 truncate text-[13px] text-[var(--color-texto-suave)]">{subtitulo}</p>
          ) : null}
        </div>
        {accion ? <div className="shrink-0">{accion}</div> : null}
      </div>
    </header>
  );
}
