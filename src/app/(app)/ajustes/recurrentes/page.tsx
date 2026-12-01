'use client';

import { CalendarClock, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { Cabecera } from '@/components/cabecera';
import { Boton } from '@/components/ui/boton';
import { CampoImporte, CampoSelect, CampoTexto } from '@/components/ui/campos';
import { EstadoVacio, MensajeError, MensajeExito } from '@/components/ui/estados';
import { cx } from '@/components/ui/estilos';
import { TituloSeccion } from '@/components/ui/tarjeta';
import { useBaseDatos } from '@/lib/almacen/almacen';
import { alternarRecurrente, borrarRecurrente, crearRecurrente } from '@/lib/almacen/acciones';
import { cuentaPorId, listarCategorias, listarCuentas } from '@/lib/almacen/consultas';
import { parsearImporte } from '@/lib/dinero';
import { euros } from '@/lib/formato';

export default function PaginaRecurrentes() {
  const base = useBaseDatos();
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const cuentas = listarCuentas(base, { soloActivas: true });
  const categorias = listarCategorias(base);
  const recurrentes = base.recurrentes
    .slice()
    .sort((a, b) => a.diaDelMes - b.diaDelMes || a.nombre.localeCompare(b.nombre, 'es'));

  function crear(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    setAviso(null);

    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);

    const nombre = String(datos.get('nombre') ?? '').trim();
    if (nombre.length === 0) {
      setError('Ponle un nombre');
      return;
    }

    const importe = parsearImporte(String(datos.get('importe') ?? ''));
    if (importe === null || importe <= 0) {
      setError('El importe tiene que ser mayor que 0');
      return;
    }

    const dia = Number(datos.get('diaDelMes') ?? 1);
    if (!Number.isInteger(dia) || dia < 1 || dia > 31) {
      setError('El día tiene que estar entre 1 y 31');
      return;
    }

    const cuentaId = String(datos.get('cuentaId') ?? '');
    if (!cuentaId) {
      setError('Elige una cuenta');
      return;
    }

    crearRecurrente({
      nombre,
      importe,
      diaDelMes: dia,
      tipo: String(datos.get('tipo')) === 'INGRESO' ? 'INGRESO' : 'GASTO',
      activo: true,
      cuentaId,
      categoriaId: String(datos.get('categoriaId') ?? '') || null,
    });

    formulario.reset();
    setAviso('Gasto recurrente añadido');
  }

  return (
    <>
      <Cabecera titulo="Gastos recurrentes" subtitulo="Lo que se repite cada mes" volverA="/ajustes" />

      <div className="flex flex-col gap-5 px-4 py-4">
        <p className="rounded-xl bg-[var(--color-marca-suave)] px-3.5 py-3 text-[13px] text-[var(--color-marca)]">
          Los recurrentes que aún no han pasado este mes se descuentan del gasto diario seguro.
        </p>

        <section>
          <TituloSeccion>Programados</TituloSeccion>
          {recurrentes.length === 0 ? (
            <EstadoVacio
              titulo="Nada programado"
              descripcion="Añade el alquiler, la nómina o las suscripciones."
              icono={<CalendarClock className="h-5 w-5" aria-hidden />}
            />
          ) : (
            <ul className="tarjeta divide-y divide-[var(--color-borde)] overflow-hidden">
              {recurrentes.map((recurrente) => (
                <li
                  key={recurrente.id}
                  className={cx(
                    'flex items-center gap-3 px-3.5 py-2.5',
                    !recurrente.activo && 'opacity-50',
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
                      {cuentaPorId(base, recurrente.cuentaId)?.nombre ?? '—'}
                    </span>
                  </span>

                  <span
                    className={cx(
                      'cifras shrink-0 text-sm font-semibold',
                      recurrente.tipo === 'INGRESO' && 'text-[var(--color-ingreso)]',
                    )}
                  >
                    {recurrente.tipo === 'INGRESO' ? '+' : '−'}
                    {euros(recurrente.importe)}
                  </span>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={recurrente.activo}
                    aria-label={recurrente.activo ? 'Desactivar' : 'Activar'}
                    onClick={() => alternarRecurrente(recurrente.id, !recurrente.activo)}
                    className={cx(
                      'relative h-6 w-11 shrink-0 rounded-full transition-colors',
                      recurrente.activo ? 'bg-[var(--color-marca)]' : 'bg-[var(--color-borde-fuerte)]',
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
                    onClick={() => {
                      if (window.confirm(`¿Borrar «${recurrente.nombre}»?`)) {
                        borrarRecurrente(recurrente.id);
                      }
                    }}
                    className="shrink-0 rounded-lg p-1.5 text-[var(--color-texto-suave)] hover:bg-[var(--color-error-fondo)] hover:text-[var(--color-gasto)]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <TituloSeccion>Añadir recurrente</TituloSeccion>
          {cuentas.length === 0 ? (
            <p className="rounded-xl bg-[var(--color-aviso-fondo)] px-3.5 py-3 text-sm text-[var(--color-aviso-texto)]">
              Crea una cuenta antes de programar recurrentes.
            </p>
          ) : (
            <form onSubmit={crear} className="tarjeta flex flex-col gap-3.5 p-4">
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
              <CampoSelect
                nombre="cuentaId"
                etiqueta="Cuenta"
                requerido
                opciones={cuentas.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
              />
              <CampoSelect
                nombre="categoriaId"
                etiqueta="Categoría"
                opciones={categorias.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
                vacio="Sin categoría"
              />

              {error ? <MensajeError>{error}</MensajeError> : null}
              {aviso ? <MensajeExito>{aviso}</MensajeExito> : null}

              <Boton type="submit">
                <Plus className="h-4 w-4" aria-hidden />
                Añadir
              </Boton>
            </form>
          )}
        </section>
      </div>
    </>
  );
}
