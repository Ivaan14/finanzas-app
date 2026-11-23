import { CAMPO, ETIQUETA, cx } from '@/components/ui/estilos';

type Base = {
  nombre: string;
  etiqueta: string;
  ayuda?: string;
  requerido?: boolean;
  className?: string;
};

function Envoltura({
  nombre,
  etiqueta,
  ayuda,
  requerido,
  className,
  children,
}: Base & { children: React.ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={nombre} className={ETIQUETA}>
        {etiqueta}
        {requerido ? <span className="ml-0.5 text-[var(--color-gasto)]">*</span> : null}
      </label>
      {children}
      {ayuda ? (
        <p className="mt-1.5 text-xs text-[var(--color-texto-suave)]">{ayuda}</p>
      ) : null}
    </div>
  );
}

export function CampoTexto({
  tipo = 'text',
  valorInicial,
  marcador,
  ...base
}: Base & {
  tipo?: 'text' | 'date' | 'number' | 'password' | 'url';
  valorInicial?: string | number;
  marcador?: string;
  paso?: string;
}) {
  return (
    <Envoltura {...base}>
      <input
        id={base.nombre}
        name={base.nombre}
        type={tipo}
        defaultValue={valorInicial}
        placeholder={marcador}
        required={base.requerido}
        className={CAMPO}
      />
    </Envoltura>
  );
}

/** Importe en formato español: acepta coma decimal. */
export function CampoImporte({
  valorInicial,
  ...base
}: Base & { valorInicial?: string | number }) {
  return (
    <Envoltura {...base}>
      <div className="relative">
        <input
          id={base.nombre}
          name={base.nombre}
          type="text"
          inputMode="decimal"
          defaultValue={valorInicial}
          placeholder="0,00"
          required={base.requerido}
          className={cx(CAMPO, 'cifras pr-9 text-right')}
        />
        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-[var(--color-texto-suave)]">
          €
        </span>
      </div>
    </Envoltura>
  );
}

export function CampoSelect({
  opciones,
  valorInicial,
  vacio,
  ...base
}: Base & {
  opciones: { valor: string; etiqueta: string }[];
  valorInicial?: string;
  vacio?: string;
}) {
  return (
    <Envoltura {...base}>
      <select
        id={base.nombre}
        name={base.nombre}
        defaultValue={valorInicial ?? ''}
        required={base.requerido}
        className={cx(CAMPO, 'appearance-none bg-[length:16px] pr-9')}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23697086' stroke-width='2.2' stroke-linecap='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 0.75rem center',
        }}
      >
        {vacio ? <option value="">{vacio}</option> : null}
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.etiqueta}
          </option>
        ))}
      </select>
    </Envoltura>
  );
}

export function CampoAreaTexto({
  valorInicial,
  filas = 3,
  ...base
}: Base & { valorInicial?: string; filas?: number }) {
  return (
    <Envoltura {...base}>
      <textarea
        id={base.nombre}
        name={base.nombre}
        rows={filas}
        defaultValue={valorInicial}
        className={cx(CAMPO, 'resize-y')}
      />
    </Envoltura>
  );
}

export function CampoInterruptor({
  nombre,
  etiqueta,
  ayuda,
  activoInicial,
}: {
  nombre: string;
  etiqueta: string;
  ayuda?: string;
  activoInicial?: boolean;
}) {
  return (
    <label
      htmlFor={nombre}
      className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-[var(--color-borde)] bg-[var(--color-panel)] px-3.5 py-3"
    >
      <span className="min-w-0">
        <span className="block text-[15px] font-medium">{etiqueta}</span>
        {ayuda ? (
          <span className="mt-0.5 block text-xs text-[var(--color-texto-suave)]">{ayuda}</span>
        ) : null}
      </span>
      <input
        id={nombre}
        name={nombre}
        type="checkbox"
        defaultChecked={activoInicial}
        className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-marca)]"
      />
    </label>
  );
}

/**
 * Orden fijo de hues categoricos, validado para daltonismo (los pares
 * contiguos mantienen separacion suficiente). No se cicla ni se generan
 * colores nuevos: el gris queda reservado para "Sin categoria".
 */
const COLORES = [
  '#0284c7',
  '#c97a07',
  '#7c3aed',
  '#0d9488',
  '#d6455c',
  '#65a30d',
  '#db2777',
  '#64748b',
];

export function CampoColor({
  nombre,
  etiqueta,
  valorInicial,
}: {
  nombre: string;
  etiqueta: string;
  valorInicial?: string;
}) {
  return (
    <fieldset>
      <legend className={ETIQUETA}>{etiqueta}</legend>
      <div className="flex flex-wrap gap-2">
        {COLORES.map((color) => (
          <label key={color} className="cursor-pointer">
            <input
              type="radio"
              name={nombre}
              value={color}
              defaultChecked={(valorInicial ?? COLORES[0]) === color}
              className="peer sr-only"
            />
            <span
              aria-hidden
              style={{ backgroundColor: color }}
              className="block h-8 w-8 rounded-full ring-2 ring-transparent ring-offset-2 peer-checked:ring-[var(--color-texto)]"
            />
            <span className="sr-only">{color}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
