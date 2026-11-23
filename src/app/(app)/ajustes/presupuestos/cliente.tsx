'use client';

import { useActionState } from 'react';

import { IconoCategoria } from '@/components/icono-categoria';
import { BotonEnvio } from '@/components/ui/boton-envio';
import { MensajeError, MensajeExito } from '@/components/ui/estados';
import { CAMPO, cx } from '@/components/ui/estilos';
import type { ResultadoAccion } from '@/lib/validacion';

type CategoriaVista = {
  id: string;
  nombre: string;
  color: string;
  icono: string;
  importe: string;
};

export function FormularioPresupuestos({
  accion,
  categorias,
}: {
  accion: (previo: ResultadoAccion, datos: FormData) => Promise<ResultadoAccion>;
  categorias: CategoriaVista[];
}) {
  const [estado, enviar] = useActionState<ResultadoAccion, FormData>(accion, { ok: true });

  return (
    <form action={enviar} className="flex flex-col gap-3">
      <ul className="tarjeta divide-y divide-[var(--color-borde)] overflow-hidden">
        {categorias.map((categoria) => (
          <li key={categoria.id} className="flex items-center gap-3 px-3.5 py-2.5">
            <span
              aria-hidden
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: categoria.color }}
            >
              <IconoCategoria nombre={categoria.icono} className="h-4 w-4" />
            </span>
            <label htmlFor={`presupuesto_${categoria.id}`} className="min-w-0 flex-1 truncate text-[15px]">
              {categoria.nombre}
            </label>
            <div className="relative w-28 shrink-0">
              <input
                id={`presupuesto_${categoria.id}`}
                name={`presupuesto_${categoria.id}`}
                type="text"
                inputMode="decimal"
                defaultValue={categoria.importe}
                placeholder="—"
                className={cx(CAMPO, 'cifras py-1.5 pr-7 text-right text-sm')}
              />
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--color-texto-suave)]">
                €
              </span>
            </div>
          </li>
        ))}
      </ul>

      {estado.error ? <MensajeError>{estado.error}</MensajeError> : null}
      {estado.ok && estado.mensaje ? <MensajeExito>{estado.mensaje}</MensajeExito> : null}

      <BotonEnvio>Guardar presupuestos</BotonEnvio>
    </form>
  );
}

export function FormularioObjetivo({
  accion,
  valorInicial,
  mes,
}: {
  accion: (previo: ResultadoAccion, datos: FormData) => Promise<ResultadoAccion>;
  valorInicial: string;
  mes: string;
}) {
  const [estado, enviar] = useActionState<ResultadoAccion, FormData>(accion, { ok: true });

  return (
    <form action={enviar} className="tarjeta flex flex-col gap-3 p-4">
      <label htmlFor="objetivo" className="text-[15px] font-medium">
        Quiero ahorrar en {mes}
      </label>
      <div className="relative">
        <input
          id="objetivo"
          name="objetivo"
          type="text"
          inputMode="decimal"
          defaultValue={valorInicial}
          placeholder="0,00"
          className={cx(CAMPO, 'cifras pr-9 text-right')}
        />
        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-[var(--color-texto-suave)]">
          €
        </span>
      </div>
      <p className="text-xs text-[var(--color-texto-suave)]">
        Este importe se reserva del gasto diario seguro hasta que lo metas en una hucha.
      </p>

      {estado.error ? <MensajeError>{estado.error}</MensajeError> : null}
      {estado.ok && estado.mensaje ? <MensajeExito>{estado.mensaje}</MensajeExito> : null}

      <BotonEnvio>Guardar objetivo</BotonEnvio>
    </form>
  );
}
