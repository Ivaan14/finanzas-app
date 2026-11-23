'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useActionState, useTransition } from 'react';

import { BotonEnvio } from '@/components/ui/boton-envio';
import { CampoImporte, CampoSelect, CampoTexto } from '@/components/ui/campos';
import { MensajeError, MensajeExito } from '@/components/ui/estados';
import { cx } from '@/components/ui/estilos';
import type { ResultadoAccion } from '@/lib/validacion';

import { alternarRecurrente, borrarRecurrente } from './acciones';

type Opcion = { valor: string; etiqueta: string };

export function FormularioRecurrente({
  accion,
  cuentas,
  categorias,
}: {
  accion: (previo: ResultadoAccion, datos: FormData) => Promise<ResultadoAccion>;
  cuentas: Opcion[];
  categorias: Opcion[];
}) {
  const [estado, enviar] = useActionState<ResultadoAccion, FormData>(accion, { ok: true });

  return (
    <form action={enviar} className="tarjeta flex flex-col gap-3.5 p-4">
      <CampoTexto nombre="nombre" etiqueta="Nombre" requerido marcador="Alquiler" />
      <div className="grid grid-cols-2 gap-3">
        <CampoImporte nombre="importe" etiqueta="Importe" requerido />
        <CampoTexto
          nombre="diaDelMes"
          etiqueta="Día del mes"
          tipo="number"
          requerido
          valorInicial={1}
        />
      </div>
      <CampoSelect
        nombre="tipo"
        etiqueta="Tipo"
        requerido
        opciones={[
          { valor: 'GASTO', etiqueta: 'Gasto' },
          { valor: 'INGRESO', etiqueta: 'Ingreso (nómina)' },
        ]}
        valorInicial="GASTO"
      />
      <CampoSelect nombre="cuentaId" etiqueta="Cuenta" requerido opciones={cuentas} vacio="Elige" />
      <CampoSelect
        nombre="categoriaId"
        etiqueta="Categoría"
        opciones={categorias}
        vacio="Sin categoría"
      />

      {estado.error ? <MensajeError>{estado.error}</MensajeError> : null}
      {estado.ok && estado.mensaje ? <MensajeExito>{estado.mensaje}</MensajeExito> : null}

      <BotonEnvio>
        <Plus className="h-4 w-4" aria-hidden />
        Añadir
      </BotonEnvio>
    </form>
  );
}

export function FilaRecurrente({
  recurrente,
}: {
  recurrente: {
    id: string;
    nombre: string;
    importe: string;
    diaDelMes: number;
    tipo: 'GASTO' | 'INGRESO' | 'TRANSFERENCIA';
    activo: boolean;
    cuenta: string;
  };
}) {
  const [pendiente, iniciar] = useTransition();

  return (
    <li
      className={cx(
        'flex items-center gap-3 px-3.5 py-2.5',
        (!recurrente.activo || pendiente) && 'opacity-50',
      )}
    >
      <span
        aria-hidden
        className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg bg-[var(--color-panel-suave)] text-[11px] font-bold leading-none text-[var(--color-texto-suave)]"
      >
        {recurrente.diaDelMes}
        <span className="text-[8px] font-medium">día</span>
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium">{recurrente.nombre}</span>
        <span className="block truncate text-xs text-[var(--color-texto-suave)]">
          {recurrente.cuenta}
        </span>
      </span>

      <span
        className={cx(
          'cifras shrink-0 text-sm font-semibold',
          recurrente.tipo === 'INGRESO' && 'text-[var(--color-ingreso)]',
        )}
      >
        {recurrente.tipo === 'INGRESO' ? '+' : '−'}
        {recurrente.importe}
      </span>

      <button
        type="button"
        role="switch"
        aria-checked={recurrente.activo}
        aria-label={recurrente.activo ? 'Desactivar' : 'Activar'}
        disabled={pendiente}
        onClick={() => iniciar(() => void alternarRecurrente(recurrente.id, !recurrente.activo))}
        className={cx(
          'relative h-6 w-11 shrink-0 rounded-full transition-colors',
          recurrente.activo ? 'bg-[var(--color-marca)]' : 'bg-slate-300',
        )}
      >
        <span
          aria-hidden
          className={cx(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform',
            recurrente.activo ? 'translate-x-5.5' : 'translate-x-0.5',
          )}
        />
      </button>

      <button
        type="button"
        aria-label={`Borrar ${recurrente.nombre}`}
        disabled={pendiente}
        onClick={() => {
          if (window.confirm(`¿Borrar «${recurrente.nombre}»?`)) {
            iniciar(() => void borrarRecurrente(recurrente.id));
          }
        }}
        className="shrink-0 rounded-lg p-1.5 text-[var(--color-texto-suave)] hover:bg-rose-50 hover:text-[var(--color-gasto)]"
      >
        <Trash2 className="h-4 w-4" aria-hidden />
      </button>
    </li>
  );
}
