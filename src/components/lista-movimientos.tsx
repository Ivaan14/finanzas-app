import { ArrowLeftRight } from 'lucide-react';
import Link from 'next/link';

import { IconoCategoria } from '@/components/icono-categoria';
import type { BaseDatos, Movimiento } from '@/lib/almacen/tipos';
import { categoriaPorId, cuentaPorId } from '@/lib/almacen/consultas';
import { inicioDelDia } from '@/lib/fechas';
import { capitalizar, euros, fechaRelativa } from '@/lib/formato';

function agruparPorDia(movimientos: Movimiento[]) {
  const grupos = new Map<string, { fecha: string; movimientos: Movimiento[] }>();
  for (const movimiento of movimientos) {
    const clave = inicioDelDia(new Date(movimiento.fecha)).toISOString();
    const grupo = grupos.get(clave) ?? { fecha: movimiento.fecha, movimientos: [] };
    grupo.movimientos.push(movimiento);
    grupos.set(clave, grupo);
  }
  return [...grupos.values()];
}

export function ListaMovimientos({
  movimientos,
  base,
  agrupar = true,
}: {
  movimientos: Movimiento[];
  base: BaseDatos;
  agrupar?: boolean;
}) {
  if (!agrupar) {
    return (
      <ul className="tarjeta divide-y divide-[var(--color-borde)] overflow-hidden">
        {movimientos.map((movimiento) => (
          <FilaMovimiento key={movimiento.id} movimiento={movimiento} base={base} />
        ))}
      </ul>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {agruparPorDia(movimientos).map((grupo) => (
        <section key={grupo.fecha}>
          <h3 className="mb-1.5 px-1 text-[12px] font-semibold uppercase tracking-wide text-[var(--color-texto-suave)]">
            {capitalizar(fechaRelativa(grupo.fecha))}
          </h3>
          <ul className="tarjeta divide-y divide-[var(--color-borde)] overflow-hidden">
            {grupo.movimientos.map((movimiento) => (
              <FilaMovimiento key={movimiento.id} movimiento={movimiento} base={base} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function FilaMovimiento({ movimiento, base }: { movimiento: Movimiento; base: BaseDatos }) {
  const esTransferencia = movimiento.tipo === 'TRANSFERENCIA';
  const esIngreso = movimiento.tipo === 'INGRESO';

  const categoria = categoriaPorId(base, movimiento.categoriaId);
  const cuenta = cuentaPorId(base, movimiento.cuentaId);
  const destino = movimiento.cuentaDestinoId
    ? cuentaPorId(base, movimiento.cuentaDestinoId)
    : undefined;

  const color = esTransferencia
    ? 'var(--color-ahorro)'
    : esIngreso
      ? 'var(--color-ingreso)'
      : (categoria?.color ?? '#64748b');

  const signo = esTransferencia ? '' : esIngreso ? '+' : '−';
  const claseImporte = esTransferencia
    ? 'text-[var(--color-texto-suave)]'
    : esIngreso
      ? 'text-[var(--color-ingreso)]'
      : 'text-[var(--color-texto)]';

  const detalle = esTransferencia
    ? `${cuenta?.nombre ?? '—'} → ${destino?.nombre ?? '—'}`
    : `${categoria?.nombre ?? 'Sin categoría'} · ${cuenta?.nombre ?? '—'}`;

  return (
    <li>
      <Link
        href={`/movimientos/editar?id=${movimiento.id}`}
        className="flex items-center gap-3 px-3.5 py-3 transition-colors hover:bg-[var(--color-panel-suave)]"
      >
        <span
          aria-hidden
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
          style={{ backgroundColor: color }}
        >
          {esTransferencia ? (
            <ArrowLeftRight className="h-4 w-4" />
          ) : (
            <IconoCategoria nombre={categoria?.icono} className="h-4 w-4" />
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-[15px] font-medium">{movimiento.concepto}</span>
            {movimiento.esDemo ? (
              <span className="shrink-0 rounded-full bg-[var(--color-aviso-fondo)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--color-aviso-texto)]">
                demo
              </span>
            ) : null}
          </span>
          <span className="block truncate text-xs text-[var(--color-texto-suave)]">{detalle}</span>
        </span>

        <span className={`cifras shrink-0 text-[15px] font-semibold ${claseImporte}`}>
          {signo}
          {euros(movimiento.importe)}
        </span>
      </Link>
    </li>
  );
}
