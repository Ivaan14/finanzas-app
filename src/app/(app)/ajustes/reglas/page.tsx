'use client';

import { Plus, Tags, Trash2, Wand2 } from 'lucide-react';
import { useState } from 'react';

import { Cabecera } from '@/components/cabecera';
import { IconoCategoria } from '@/components/icono-categoria';
import { Boton } from '@/components/ui/boton';
import { CampoSelect, CampoTexto } from '@/components/ui/campos';
import { EstadoVacio, MensajeError, MensajeExito } from '@/components/ui/estados';
import { cx } from '@/components/ui/estilos';
import { TituloSeccion } from '@/components/ui/tarjeta';
import { useBaseDatos } from '@/lib/almacen/almacen';
import { alternarRegla, borrarRegla, crearRegla, reaplicarReglas } from '@/lib/almacen/acciones';
import { categoriaPorId, listarCategorias } from '@/lib/almacen/consultas';

export default function PaginaReglas() {
  const base = useBaseDatos();
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const reglas = base.reglas
    .slice()
    .sort((a, b) => a.prioridad - b.prioridad || a.palabraClave.localeCompare(b.palabraClave, 'es'));

  function crear(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    setAviso(null);

    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);

    const palabraClave = String(datos.get('palabraClave') ?? '').trim();
    if (palabraClave.length === 0) {
      setError('Escribe la palabra clave');
      return;
    }

    const categoriaId = String(datos.get('categoriaId') ?? '');
    if (!categoriaId) {
      setError('Elige una categoría');
      return;
    }

    const salida = crearRegla({
      palabraClave,
      categoriaId,
      prioridad: Number(datos.get('prioridad') ?? 100) || 100,
    });

    if (!salida.ok) {
      setError(salida.error);
      return;
    }

    formulario.reset();
    setAviso('Regla creada');
  }

  return (
    <>
      <Cabecera
        titulo="Reglas de categoría"
        subtitulo={`${reglas.length} regla${reglas.length === 1 ? '' : 's'}`}
        volverA="/ajustes"
      />

      <div className="flex flex-col gap-5 px-4 py-4">
        <p className="rounded-xl bg-[var(--color-marca-suave)] px-3.5 py-3 text-[13px] text-[var(--color-marca)]">
          Al escribir el concepto de un gasto se compara con estas palabras. Gana la de prioridad
          más baja. Si no encaja ninguna, va a «Sin categoría».
        </p>

        <Boton
          variante="secundario"
          onClick={() => {
            const cambiados = reaplicarReglas();
            setAviso(
              cambiados === 0
                ? 'No había movimientos sin categoría que encajen'
                : `${cambiados} movimiento${cambiados === 1 ? '' : 's'} recategorizado${cambiados === 1 ? '' : 's'}`,
            );
          }}
        >
          <Wand2 className="h-4 w-4" aria-hidden />
          Recategorizar lo que no tiene categoría
        </Boton>

        {aviso ? <MensajeExito>{aviso}</MensajeExito> : null}

        <section>
          <TituloSeccion>Nueva regla</TituloSeccion>
          <form onSubmit={crear} className="tarjeta flex flex-col gap-3.5 p-4">
            <CampoTexto
              nombre="palabraClave"
              etiqueta="Palabra clave"
              requerido
              marcador="Mercadona"
              ayuda="Se busca dentro del concepto, sin distinguir mayúsculas ni tildes."
            />
            <CampoSelect
              nombre="categoriaId"
              etiqueta="Categoría"
              requerido
              opciones={listarCategorias(base).map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
              vacio="Elige una categoría"
            />
            <CampoTexto
              nombre="prioridad"
              etiqueta="Prioridad"
              tipo="number"
              valorInicial={100}
              ayuda="Número más bajo = se comprueba antes."
            />

            {error ? <MensajeError>{error}</MensajeError> : null}

            <Boton type="submit">
              <Plus className="h-4 w-4" aria-hidden />
              Añadir regla
            </Boton>
          </form>
        </section>

        <section>
          <TituloSeccion>Reglas</TituloSeccion>
          {reglas.length === 0 ? (
            <EstadoVacio
              titulo="Sin reglas"
              descripcion="Crea la primera para que los gastos se categoricen solos."
              icono={<Tags className="h-5 w-5" aria-hidden />}
            />
          ) : (
            <ul className="tarjeta divide-y divide-[var(--color-borde)] overflow-hidden">
              {reglas.map((regla) => {
                const categoria = categoriaPorId(base, regla.categoriaId);
                return (
                  <li
                    key={regla.id}
                    className={cx(
                      'flex items-center gap-3 px-3.5 py-2.5',
                      !regla.activa && 'opacity-50',
                    )}
                  >
                    <span
                      aria-hidden
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: categoria?.color ?? '#64748b' }}
                    >
                      <IconoCategoria nombre={categoria?.icono} className="h-4 w-4" />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium">
                        {regla.palabraClave}
                      </span>
                      <span className="block truncate text-xs text-[var(--color-texto-suave)]">
                        {categoria?.nombre ?? '—'} · prioridad {regla.prioridad}
                      </span>
                    </span>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={regla.activa}
                      aria-label={regla.activa ? 'Desactivar regla' : 'Activar regla'}
                      onClick={() => alternarRegla(regla.id, !regla.activa)}
                      className={cx(
                        'relative h-6 w-11 shrink-0 rounded-full transition-colors',
                        regla.activa ? 'bg-[var(--color-marca)]' : 'bg-[var(--color-borde-fuerte)]',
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
                      onClick={() => {
                        if (window.confirm(`¿Borrar la regla «${regla.palabraClave}»?`)) {
                          borrarRegla(regla.id);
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
        </section>
      </div>
    </>
  );
}
