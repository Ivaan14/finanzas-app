'use client';

import { Plus, Trash2, Zap } from 'lucide-react';
import { useState } from 'react';

import { Cabecera } from '@/components/cabecera';
import { IconoCategoria } from '@/components/icono-categoria';
import { Boton } from '@/components/ui/boton';
import { CampoImporte, CampoSelect, CampoTexto } from '@/components/ui/campos';
import { EstadoVacio, MensajeError, MensajeExito } from '@/components/ui/estados';
import { CAMPO, ETIQUETA, cx } from '@/components/ui/estilos';
import { TituloSeccion } from '@/components/ui/tarjeta';
import { useBaseDatos } from '@/lib/almacen/almacen';
import { borrarAccesoRapido, crearAccesoRapido, editarAccesoRapido } from '@/lib/almacen/acciones';
import { categoriaPorId, listarCategorias } from '@/lib/almacen/consultas';
import { aTextoImporte, parsearImporte } from '@/lib/dinero';

const EMOJIS = ['☕', '🍽️', '🛒', '⛽', '🚇', '🍺', '🥐', '🍕', '💊', '🎬', '🚕', '📱', '🧾', '🎁'];

export default function PaginaAccesosRapidos() {
  const base = useBaseDatos();
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [emoji, setEmoji] = useState('☕');

  const categorias = listarCategorias(base).filter((categoria) => categoria.tipo === 'GASTO');
  const accesos = base.accesosRapidos.slice().sort((a, b) => a.orden - b.orden);

  function crear(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    setAviso(null);

    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);

    const nombre = String(datos.get('nombre') ?? '').trim();
    if (nombre.length === 0) {
      setError('Ponle un nombre al botón');
      return;
    }

    const importe = parsearImporte(String(datos.get('importe') ?? ''));
    if (importe === null || importe <= 0) {
      setError('El importe tiene que ser mayor que 0');
      return;
    }

    crearAccesoRapido({
      emoji,
      nombre,
      importe,
      categoriaId: String(datos.get('categoriaId') ?? '') || null,
    });

    formulario.reset();
    setAviso('Botón añadido');
  }

  return (
    <>
      <Cabecera titulo="Gasto en 1 toque" subtitulo="Tus gastos de siempre" volverA="/ajustes" />

      <div className="flex flex-col gap-5 px-4 py-4">
        <p className="rounded-xl bg-[var(--color-marca-suave)] px-3.5 py-3 text-[13px] text-[var(--color-marca)]">
          Estos botones salen en el panel. Un toque y el gasto queda apuntado, con su categoría y
          su redondeo si lo tienes activo.
        </p>

        <section>
          <TituloSeccion>Tus botones</TituloSeccion>
          {accesos.length === 0 ? (
            <EstadoVacio
              titulo="Sin botones"
              descripcion="Crea los gastos que repites: el café, el menú, el metro."
              icono={<Zap className="h-5 w-5" aria-hidden />}
            />
          ) : (
            <ul className="tarjeta divide-y divide-[var(--color-borde)] overflow-hidden">
              {accesos.map((acceso) => {
                const categoria = categoriaPorId(base, acceso.categoriaId);
                return (
                  <li key={acceso.id} className="flex items-center gap-3 px-3.5 py-2.5">
                    <span aria-hidden className="text-[22px] leading-none">
                      {acceso.emoji}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium">{acceso.nombre}</span>
                      <span className="flex items-center gap-1 truncate text-xs text-[var(--color-texto-suave)]">
                        {categoria ? (
                          <>
                            <IconoCategoria nombre={categoria.icono} className="h-3 w-3" />
                            {categoria.nombre}
                          </>
                        ) : (
                          'Según las reglas'
                        )}
                      </span>
                    </span>

                    <label className="relative w-24 shrink-0">
                      <span className="sr-only">Importe de {acceso.nombre}</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        defaultValue={aTextoImporte(acceso.importe)}
                        onBlur={(e) => {
                          const nuevo = parsearImporte(e.target.value);
                          if (nuevo === null || nuevo <= 0) {
                            e.target.value = aTextoImporte(acceso.importe);
                            return;
                          }
                          editarAccesoRapido(acceso.id, { ...acceso, importe: nuevo });
                        }}
                        className={cx(CAMPO, 'cifras py-1.5 pr-6 text-right text-sm')}
                      />
                      <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-[var(--color-texto-suave)]">
                        €
                      </span>
                    </label>

                    <button
                      type="button"
                      aria-label={`Borrar ${acceso.nombre}`}
                      onClick={() => {
                        if (window.confirm(`¿Borrar el botón «${acceso.nombre}»?`)) {
                          borrarAccesoRapido(acceso.id);
                        }
                      }}
                      className="shrink-0 rounded-lg p-1.5 text-[var(--color-texto-suave)] hover:bg-[var(--color-error-fondo)] hover:text-[var(--color-gasto)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {accesos.length > 0 ? (
            <p className="mt-2 px-1 text-xs text-[var(--color-texto-suave)]">
              Toca un importe para cambiarlo. Se guarda al salir del campo.
            </p>
          ) : null}
        </section>

        <section>
          <TituloSeccion>Añadir botón</TituloSeccion>
          <form onSubmit={crear} className="tarjeta flex flex-col gap-3.5 p-4">
            <fieldset>
              <legend className={ETIQUETA}>Icono</legend>
              <div className="flex flex-wrap gap-1.5">
                {EMOJIS.map((opcion) => (
                  <button
                    key={opcion}
                    type="button"
                    onClick={() => setEmoji(opcion)}
                    aria-pressed={emoji === opcion}
                    className={cx(
                      'flex h-10 w-10 items-center justify-center rounded-xl border text-[20px]',
                      emoji === opcion
                        ? 'border-[var(--color-marca)] bg-[var(--color-marca-suave)]'
                        : 'border-[var(--color-borde)] bg-[var(--color-panel)]',
                    )}
                  >
                    {opcion}
                  </button>
                ))}
              </div>
            </fieldset>

            <CampoTexto nombre="nombre" etiqueta="Nombre" requerido marcador="Café" />
            <CampoImporte nombre="importe" etiqueta="Importe" requerido />
            <CampoSelect
              nombre="categoriaId"
              etiqueta="Categoría"
              opciones={categorias.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
              vacio="Dejar que decidan las reglas"
            />

            {error ? <MensajeError>{error}</MensajeError> : null}
            {aviso ? <MensajeExito>{aviso}</MensajeExito> : null}

            <Boton type="submit">
              <Plus className="h-4 w-4" aria-hidden />
              Añadir
            </Boton>
          </form>
        </section>
      </div>
    </>
  );
}
