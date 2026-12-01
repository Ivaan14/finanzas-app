'use client';

import { ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { pintaMal, revisarAlmacen, type EstadoAlmacen } from '@/lib/almacen/diagnostico';

/**
 * Avisa cuando el navegador no va a conservar los datos. Mejor saberlo el
 * primer dia que descubrirlo cuando desaparecen tres meses de gastos.
 */
export function AvisoAlmacen() {
  const [estado, setEstado] = useState<EstadoAlmacen | null>(null);

  useEffect(() => {
    void revisarAlmacen().then(setEstado);
  }, []);

  if (!estado || !pintaMal(estado)) return null;

  return (
    <div
      role="alert"
      className="rounded-2xl border border-[var(--color-error-borde)] bg-[var(--color-error-fondo)] p-4 text-[var(--color-error-texto)]"
    >
      <p className="flex items-center gap-2 font-semibold">
        <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden />
        Tus datos no se están guardando
      </p>
      <p className="mt-1.5 text-[13px] leading-relaxed">
        Este navegador no conserva lo que apuntas: al cerrarlo se perderá. Casi siempre es la
        navegación privada de Safari. Abre la app en una pestaña normal.
      </p>
      <Link
        href="/ajustes"
        className="mt-2.5 inline-block text-[13px] font-semibold underline underline-offset-2"
      >
        Ver el estado del almacenamiento
      </Link>
    </div>
  );
}
