'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

import { euros, porcentaje } from '@/lib/formato';

/** `total` en centimos. */
export type PorcionCategoria = {
  nombre: string;
  color: string;
  total: number;
};

function Tarjetita({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload?: PorcionCategoria & { fraccion?: number } }[];
}) {
  const porcion = payload?.[0]?.payload;
  if (!active || !porcion) return null;

  return (
    <div className="rounded-xl border border-[var(--color-borde)] bg-white px-3 py-2 shadow-lg">
      <p className="flex items-center gap-1.5 text-xs font-semibold">
        <span
          aria-hidden
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: porcion.color }}
        />
        {porcion.nombre}
      </p>
      <p className="cifras mt-0.5 text-xs text-[var(--color-texto-suave)]">
        {euros(porcion.total)}
        {porcion.fraccion !== undefined ? ` · ${porcentaje(porcion.fraccion)}` : ''}
      </p>
    </div>
  );
}

/**
 * Donut del gasto por categoria. El color nunca es la unica pista: debajo
 * va siempre la lista con nombre e importe de cada categoria.
 */
export function GraficoCategorias({ datos }: { datos: PorcionCategoria[] }) {
  const total = datos.reduce((acc, d) => acc + d.total, 0);
  const conFraccion = datos.map((d) => ({ ...d, fraccion: total > 0 ? d.total / total : 0 }));

  return (
    <div className="relative h-44 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={conFraccion}
            dataKey="total"
            nameKey="nombre"
            innerRadius="62%"
            outerRadius="92%"
            paddingAngle={2}
            stroke="#ffffff"
            strokeWidth={2}
            startAngle={90}
            endAngle={-270}
          >
            {conFraccion.map((porcion) => (
              <Cell key={porcion.nombre} fill={porcion.color} />
            ))}
          </Pie>
          <Tooltip content={<Tarjetita />} />
        </PieChart>
      </ResponsiveContainer>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[11px] uppercase tracking-wide text-[var(--color-texto-suave)]">
          Gasto
        </span>
        <span className="cifras text-lg font-bold">{euros(total)}</span>
      </div>
    </div>
  );
}
