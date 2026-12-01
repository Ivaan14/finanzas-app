'use client';

import { Check, Pencil, Zap } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { cx } from '@/components/ui/estilos';
import { usarAccesoRapido } from '@/lib/almacen/acciones';
import type { AccesoRapido } from '@/lib/almacen/tipos';
import { euros } from '@/lib/formato';

/** Los gastos de siempre, a un toque. */
export function AccesosRapidos({ accesos }: { accesos: AccesoRapido[] }) {
  const [recien, setRecien] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (accesos.length === 0) return null;

  const ordenados = accesos.slice().sort((a, b) => a.orden - b.orden);

  return (
    <section>
      <div className="mb-2.5 flex items-center justify-between gap-3 px-1">
        <h2 className="flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-wide text-[var(--color-texto-suave)]">
          <Zap className="h-3.5 w-3.5" aria-hidden />
          Gasto en 1 toque
        </h2>
        <Link
          href="/ajustes/rapidos"
          className="flex items-center gap-1 text-[13px] font-medium text-[var(--color-marca)]"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden />
          Editar
        </Link>
      </div>

      <ul className="grid grid-cols-2 gap-2">
        {ordenados.map((acceso) => {
          const apuntado = recien === acceso.id;
          return (
            <li key={acceso.id}>
              <button
                type="button"
                onClick={() => {
                  const salida = usarAccesoRapido(acceso.id);
                  if (!salida.ok) {
                    setError(salida.error);
                    return;
                  }
                  setError(null);
                  setRecien(acceso.id);
                  window.setTimeout(() => setRecien((v) => (v === acceso.id ? null : v)), 1600);
                }}
                className={cx(
                  'tarjeta flex w-full items-center gap-2.5 p-3 text-left transition-colors',
                  apuntado
                    ? 'border-[var(--color-ingreso)] bg-[var(--color-exito-fondo)]'
                    : 'hover:bg-[var(--color-panel-suave)] active:bg-[var(--color-panel-suave)]',
                )}
              >
                <span aria-hidden className="text-[22px] leading-none">
                  {apuntado ? (
                    <Check className="h-5 w-5 text-[var(--color-ingreso)]" />
                  ) : (
                    acceso.emoji
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium">
                    {apuntado ? 'Apuntado' : acceso.nombre}
                  </span>
                  <span className="cifras block text-[15px] font-bold">
                    {euros(acceso.importe)}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {error ? (
        <p role="alert" className="mt-2 rounded-xl bg-[var(--color-error-fondo)] px-3.5 py-2.5 text-sm text-[var(--color-error-texto)]">
          {error}
        </p>
      ) : null}
    </section>
  );
}
