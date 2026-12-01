'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { euros } from '@/lib/formato';

/** Importes en centimos. */
export type PuntoEvolucion = {
  etiqueta: string;
  ingresos: number;
  gastos: number;
  ahorro: number;
};

/* Azul/rojo en vez de verde/rojo: el par verde-rojo es indistinguible con
   deuteranopia. La leyenda y el tooltip repiten el nombre de cada serie.
   SVG entiende var(), así que las series siguen al tema sin tocar nada. */
const INGRESO = 'var(--color-serie-ingreso)';
const GASTO = 'var(--color-serie-gasto)';

/** Recibe centimos y pinta el eje en euros abreviados. */
function ejeCompacto(centimos: number): string {
  const valor = centimos / 100;
  if (Math.abs(valor) >= 1000) {
    const miles = valor / 1000;
    const texto = Number.isInteger(miles) ? String(miles) : miles.toFixed(1).replace('.', ',');
    return `${texto}k`;
  }
  return String(Math.round(valor));
}

function Tarjetita({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name?: string; dataKey?: string; value?: number; color?: string }[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="tarjeta px-3 py-2 shadow-[var(--sombra-elevada)]">
      <p className="mb-1 text-xs font-semibold capitalize">{label}</p>
      {payload.map((fila) => (
        <p key={fila.dataKey} className="flex items-center gap-1.5 text-xs">
          <span
            aria-hidden
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: fila.color }}
          />
          <span className="text-[var(--color-texto-suave)]">
            {fila.dataKey === 'ingresos' ? 'Ingresos' : 'Gastos'}
          </span>
          <span className="cifras ml-auto font-semibold">{euros(fila.value ?? 0)}</span>
        </p>
      ))}
    </div>
  );
}

export function GraficoEvolucion({ datos }: { datos: PuntoEvolucion[] }) {
  return (
    <div>
      {/* Leyenda propia: siempre visible, con el nombre al lado del color. */}
      <div className="mb-2 flex items-center gap-4 px-1">
        {[
          { nombre: 'Ingresos', color: INGRESO },
          { nombre: 'Gastos', color: GASTO },
        ].map((serie) => (
          <span
            key={serie.nombre}
            className="flex items-center gap-1.5 text-xs text-[var(--color-texto-suave)]"
          >
            <span
              aria-hidden
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: serie.color }}
            />
            {serie.nombre}
          </span>
        ))}
      </div>

      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={datos} margin={{ top: 4, right: 4, bottom: 0, left: -18 }} barGap={2}>
            <CartesianGrid
              vertical={false}
              stroke="var(--color-borde)"
              strokeDasharray="3 3"
            />
            <XAxis
              dataKey="etiqueta"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: 'var(--color-texto-suave)' }}
              dy={4}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 10, fill: 'var(--color-texto-suave)' }}
              tickFormatter={ejeCompacto}
              width={46}
            />
            <Tooltip content={<Tarjetita />} cursor={{ fill: 'color-mix(in oklab, var(--color-marca) 10%, transparent)' }} />
            <Bar dataKey="ingresos" fill={INGRESO} radius={[4, 4, 0, 0]} maxBarSize={18} />
            <Bar dataKey="gastos" fill={GASTO} radius={[4, 4, 0, 0]} maxBarSize={18} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
