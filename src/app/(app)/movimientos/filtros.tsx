'use client';

import { Filter, X } from 'lucide-react';
import { useState } from 'react';

import { Boton } from '@/components/ui/boton';
import { CAMPO, ETIQUETA, cx } from '@/components/ui/estilos';

type Opcion = { valor: string; etiqueta: string };

export type ValoresFiltro = {
  desde: string;
  hasta: string;
  cuenta: string;
  categoria: string;
  tipo: string;
  q: string;
};

export function Filtros({
  valores,
  cuentas,
  categorias,
  activos,
}: {
  valores: ValoresFiltro;
  cuentas: Opcion[];
  categorias: Opcion[];
  activos: number;
}) {
  const [abierto, setAbierto] = useState(activos > 0);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setAbierto((v) => !v)}
          aria-expanded={abierto}
          className={cx(
            'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[13px] font-semibold transition-colors',
            activos > 0
              ? 'border-[var(--color-marca)] bg-[var(--color-marca-suave)] text-[var(--color-marca)]'
              : 'border-[var(--color-borde)] bg-[var(--color-panel)] text-[var(--color-texto-suave)]',
          )}
        >
          <Filter className="h-4 w-4" aria-hidden />
          Filtros
          {activos > 0 ? (
            <span className="ml-0.5 rounded-full bg-[var(--color-marca)] px-1.5 text-[11px] text-white">
              {activos}
            </span>
          ) : null}
        </button>

        {activos > 0 ? (
          <a
            href="/movimientos"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--color-texto-suave)] hover:text-[var(--color-texto)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
            Limpiar
          </a>
        ) : null}
      </div>

      {abierto ? (
        <form method="get" action="/movimientos" className="tarjeta flex flex-col gap-3 p-4">
          <div>
            <label htmlFor="q" className={ETIQUETA}>
              Buscar
            </label>
            <input
              id="q"
              name="q"
              type="search"
              defaultValue={valores.q}
              placeholder="Concepto o comercio"
              className={CAMPO}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="desde" className={ETIQUETA}>
                Desde
              </label>
              <input id="desde" name="desde" type="date" defaultValue={valores.desde} className={CAMPO} />
            </div>
            <div>
              <label htmlFor="hasta" className={ETIQUETA}>
                Hasta
              </label>
              <input id="hasta" name="hasta" type="date" defaultValue={valores.hasta} className={CAMPO} />
            </div>
          </div>

          <div>
            <label htmlFor="cuenta" className={ETIQUETA}>
              Cuenta
            </label>
            <select id="cuenta" name="cuenta" defaultValue={valores.cuenta} className={CAMPO}>
              <option value="">Todas</option>
              {cuentas.map((c) => (
                <option key={c.valor} value={c.valor}>
                  {c.etiqueta}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="categoria" className={ETIQUETA}>
                Categoría
              </label>
              <select id="categoria" name="categoria" defaultValue={valores.categoria} className={CAMPO}>
                <option value="">Todas</option>
                {categorias.map((c) => (
                  <option key={c.valor} value={c.valor}>
                    {c.etiqueta}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tipo" className={ETIQUETA}>
                Tipo
              </label>
              <select id="tipo" name="tipo" defaultValue={valores.tipo} className={CAMPO}>
                <option value="">Todos</option>
                <option value="GASTO">Gastos</option>
                <option value="INGRESO">Ingresos</option>
                <option value="TRANSFERENCIA">Traspasos</option>
              </select>
            </div>
          </div>

          <Boton type="submit" tamano="md" className="mt-1">
            Aplicar filtros
          </Boton>
        </form>
      ) : null}
    </div>
  );
}
