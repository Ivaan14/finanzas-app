'use client';

import { Plus, RefreshCw, Trash2, Wand2 } from 'lucide-react';
import { useActionState, useTransition } from 'react';

import { IconoCategoria } from '@/components/icono-categoria';
import { BotonEnvio } from '@/components/ui/boton-envio';
import { CampoSelect, CampoTexto } from '@/components/ui/campos';
import { MensajeError, MensajeExito } from '@/components/ui/estados';
import { cx } from '@/components/ui/estilos';
import type { ResultadoAccion } from '@/lib/validacion';

import { alternarRegla, borrarRegla } from './acciones';

export type ReglaVista = {
  id: string;
  palabraClave: string;
  prioridad: number;
  activa: boolean;
  categoria: { nombre: string; color: string; icono: string };
};

export function FormularioRegla({
  accion,
  categorias,
}: {
  accion: (previo: ResultadoAccion, datos: FormData) => Promise<ResultadoAccion>;
  categorias: { valor: string; etiqueta: string }[];
}) {
  const [estado, enviar] = useActionState<ResultadoAccion, FormData>(accion, { ok: true });

  return (
    <form action={enviar} className="tarjeta flex flex-col gap-3.5 p-4">
      <CampoTexto
        nombre="palabraClave"
        etiqueta="Palabra clave"
        requerido
        marcador="Mercadona"
        ayuda="Se busca dentro del comercio, sin distinguir mayúsculas ni tildes."
      />
      <CampoSelect
        nombre="categoriaId"
        etiqueta="Categoría"
        requerido
        opciones={categorias}
        vacio="Elige una categoría"
      />
      <CampoTexto
        nombre="prioridad"
        etiqueta="Prioridad"
        tipo="number"
        valorInicial={100}
        ayuda="Número más bajo = se comprueba antes."
      />

      {estado.error ? <MensajeError>{estado.error}</MensajeError> : null}
      {estado.ok && estado.mensaje ? <MensajeExito>{estado.mensaje}</MensajeExito> : null}

      <BotonEnvio>
        <Plus className="h-4 w-4" aria-hidden />
        Añadir regla
      </BotonEnvio>
    </form>
  );
}

export function AccionesReglas({
  restaurar,
  reaplicar,
}: {
  restaurar: (previo: ResultadoAccion, datos: FormData) => Promise<ResultadoAccion>;
  reaplicar: (previo: ResultadoAccion, datos: FormData) => Promise<ResultadoAccion>;
}) {
  const [estadoR, enviarR] = useActionState<ResultadoAccion, FormData>(restaurar, { ok: true });
  const [estadoA, enviarA] = useActionState<ResultadoAccion, FormData>(reaplicar, { ok: true });

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        <form action={enviarR}>
          <BotonEnvio variante="secundario" className="w-full" textoEnviando="…">
            <RefreshCw className="h-4 w-4" aria-hidden />
            Reglas por defecto
          </BotonEnvio>
        </form>
        <form action={enviarA}>
          <BotonEnvio variante="secundario" className="w-full" textoEnviando="…">
            <Wand2 className="h-4 w-4" aria-hidden />
            Recategorizar
          </BotonEnvio>
        </form>
      </div>
      {estadoR.mensaje ? <MensajeExito>{estadoR.mensaje}</MensajeExito> : null}
      {estadoA.mensaje ? <MensajeExito>{estadoA.mensaje}</MensajeExito> : null}
    </div>
  );
}

export function FilaRegla({ regla }: { regla: ReglaVista }) {
  const [pendiente, iniciar] = useTransition();

  return (
    <li
      className={cx(
        'flex items-center gap-3 px-3.5 py-2.5 transition-opacity',
        (!regla.activa || pendiente) && 'opacity-50',
      )}
    >
      <span
        aria-hidden
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
        style={{ backgroundColor: regla.categoria.color }}
      >
        <IconoCategoria nombre={regla.categoria.icono} className="h-4 w-4" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium">{regla.palabraClave}</span>
        <span className="block truncate text-xs text-[var(--color-texto-suave)]">
          {regla.categoria.nombre} · prioridad {regla.prioridad}
        </span>
      </span>

      <button
        type="button"
        role="switch"
        aria-checked={regla.activa}
        aria-label={regla.activa ? 'Desactivar regla' : 'Activar regla'}
        disabled={pendiente}
        onClick={() => iniciar(() => void alternarRegla(regla.id, !regla.activa))}
        className={cx(
          'relative h-6 w-11 shrink-0 rounded-full transition-colors',
          regla.activa ? 'bg-[var(--color-marca)]' : 'bg-slate-300',
        )}
      >
        <span
          aria-hidden
          className={cx(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform',
            regla.activa ? 'translate-x-5.5' : 'translate-x-0.5',
          )}
        />
      </button>

      <button
        type="button"
        aria-label={`Borrar regla ${regla.palabraClave}`}
        disabled={pendiente}
        onClick={() => {
          if (window.confirm(`¿Borrar la regla «${regla.palabraClave}»?`)) {
            iniciar(() => void borrarRegla(regla.id));
          }
        }}
        className="shrink-0 rounded-lg p-1.5 text-[var(--color-texto-suave)] hover:bg-rose-50 hover:text-[var(--color-gasto)]"
      >
        <Trash2 className="h-4 w-4" aria-hidden />
      </button>
    </li>
  );
}
