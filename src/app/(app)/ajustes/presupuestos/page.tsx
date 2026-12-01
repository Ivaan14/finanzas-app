'use client';

import { useState } from 'react';

import { Cabecera } from '@/components/cabecera';
import { IconoCategoria } from '@/components/icono-categoria';
import { Boton } from '@/components/ui/boton';
import { MensajeError, MensajeExito } from '@/components/ui/estados';
import { CAMPO, cx } from '@/components/ui/estilos';
import { TituloSeccion } from '@/components/ui/tarjeta';
import { useBaseDatos } from '@/lib/almacen/almacen';
import { guardarObjetivoAhorro, guardarPresupuestos } from '@/lib/almacen/acciones';
import { listarCategorias } from '@/lib/almacen/consultas';
import { aTextoImporte, parsearImporte } from '@/lib/dinero';
import { anioMes } from '@/lib/fechas';
import { capitalizar, mesLargo } from '@/lib/formato';

export default function PaginaPresupuestos() {
  const base = useBaseDatos();
  const { anio, mes } = anioMes();
  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const categorias = listarCategorias(base).filter(
    (categoria) => categoria.tipo === 'GASTO' && !categoria.esSinCategoria,
  );
  const objetivo = base.objetivos.find((o) => o.anio === anio && o.mes === mes);

  function guardarTodo(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const datos = new FormData(evento.currentTarget);
    const valores = new Map<string, number | null>();

    for (const categoria of categorias) {
      const texto = String(datos.get(`presupuesto_${categoria.id}`) ?? '').trim();
      if (texto.length === 0) {
        valores.set(categoria.id, null);
        continue;
      }
      const importe = parsearImporte(texto);
      if (importe === null) {
        setError(`Importe no válido en ${categoria.nombre}`);
        return;
      }
      valores.set(categoria.id, importe);
    }

    guardarPresupuestos(valores);
    setAviso('Presupuestos guardados');
  }

  function guardarMeta(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const texto = String(new FormData(evento.currentTarget).get('objetivo') ?? '').trim();
    if (texto.length === 0) {
      guardarObjetivoAhorro(anio, mes, null);
      setAviso('Objetivo del mes eliminado');
      return;
    }

    const importe = parsearImporte(texto);
    if (importe === null) {
      setError('El objetivo no es un importe válido');
      return;
    }

    guardarObjetivoAhorro(anio, mes, importe);
    setAviso('Objetivo guardado');
  }

  return (
    <>
      <Cabecera titulo="Presupuestos" subtitulo="Límite mensual por categoría" volverA="/ajustes" />

      <div className="flex flex-col gap-5 px-4 py-4">
        <section>
          <TituloSeccion>Objetivo de ahorro</TituloSeccion>
          <form onSubmit={guardarMeta} className="tarjeta flex flex-col gap-3 p-4">
            <label htmlFor="objetivo" className="text-[15px] font-medium">
              Quiero ahorrar en {capitalizar(mesLargo(anio, mes))}
            </label>
            <div className="relative">
              <input
                id="objetivo"
                name="objetivo"
                type="text"
                inputMode="decimal"
                defaultValue={objetivo ? aTextoImporte(objetivo.importe) : ''}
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
            <Boton type="submit">Guardar objetivo</Boton>
          </form>
        </section>

        <section>
          <TituloSeccion>Presupuesto por categoría</TituloSeccion>
          <form onSubmit={guardarTodo} className="flex flex-col gap-3">
            <ul className="tarjeta divide-y divide-[var(--color-borde)] overflow-hidden">
              {categorias.map((categoria) => {
                const presupuesto = base.presupuestos.find((p) => p.categoriaId === categoria.id);
                return (
                  <li key={categoria.id} className="flex items-center gap-3 px-3.5 py-2.5">
                    <span
                      aria-hidden
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: categoria.color }}
                    >
                      <IconoCategoria nombre={categoria.icono} className="h-4 w-4" />
                    </span>
                    <label
                      htmlFor={`presupuesto_${categoria.id}`}
                      className="min-w-0 flex-1 truncate text-[15px]"
                    >
                      {categoria.nombre}
                    </label>
                    <div className="relative w-28 shrink-0">
                      <input
                        id={`presupuesto_${categoria.id}`}
                        name={`presupuesto_${categoria.id}`}
                        type="text"
                        inputMode="decimal"
                        defaultValue={presupuesto ? aTextoImporte(presupuesto.importeMensual) : ''}
                        placeholder="—"
                        className={cx(CAMPO, 'cifras py-1.5 pr-7 text-right text-sm')}
                      />
                      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--color-texto-suave)]">
                        €
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>

            {error ? <MensajeError>{error}</MensajeError> : null}
            {aviso ? <MensajeExito>{aviso}</MensajeExito> : null}

            <Boton type="submit">Guardar presupuestos</Boton>
          </form>
        </section>

        <p className="px-1 text-xs text-[var(--color-texto-suave)]">
          Deja una categoría vacía para no ponerle límite. Si el consumo va más de 20 puntos por
          encima del mes transcurrido, salta una alerta en el panel.
        </p>
      </div>
    </>
  );
}
