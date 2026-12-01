'use client';

import { ArrowLeftRight, Filter, Plus, X } from 'lucide-react';
import { useState } from 'react';

import { Cabecera } from '@/components/cabecera';
import { ListaMovimientos } from '@/components/lista-movimientos';
import { Boton, BotonEnlace } from '@/components/ui/boton';
import { CAMPO, ETIQUETA, cx } from '@/components/ui/estilos';
import { EstadoVacio } from '@/components/ui/estados';
import { useBaseDatos } from '@/lib/almacen/almacen';
import { listarCategorias, listarCuentas, listarMovimientos } from '@/lib/almacen/consultas';
import type { TipoMovimiento } from '@/lib/almacen/tipos';
import { desdeValorInputFecha } from '@/lib/fechas';
import { euros } from '@/lib/formato';

type Filtros = {
  desde: string;
  hasta: string;
  cuentaId: string;
  categoriaId: string;
  tipo: string;
  busqueda: string;
};

const VACIOS: Filtros = { desde: '', hasta: '', cuentaId: '', categoriaId: '', tipo: '', busqueda: '' };

export default function PaginaMovimientos() {
  const base = useBaseDatos();
  const [filtros, setFiltros] = useState<Filtros>(VACIOS);
  const [abierto, setAbierto] = useState(false);

  const activos = Object.values(filtros).filter((valor) => valor !== '').length;

  const movimientos = listarMovimientos(base, {
    ...(filtros.desde ? { desde: desdeValorInputFecha(filtros.desde) ?? undefined } : {}),
    ...(filtros.hasta ? { hasta: desdeValorInputFecha(filtros.hasta) ?? undefined } : {}),
    ...(filtros.cuentaId ? { cuentaId: filtros.cuentaId } : {}),
    ...(filtros.categoriaId ? { categoriaId: filtros.categoriaId } : {}),
    ...(filtros.tipo ? { tipo: filtros.tipo as TipoMovimiento } : {}),
    ...(filtros.busqueda ? { busqueda: filtros.busqueda } : {}),
  });

  const cuentas = listarCuentas(base);
  const categorias = listarCategorias(base);

  const sumaGastos = movimientos
    .filter((m) => m.tipo === 'GASTO')
    .reduce((acc, m) => acc + m.importe, 0);
  const sumaIngresos = movimientos
    .filter((m) => m.tipo === 'INGRESO')
    .reduce((acc, m) => acc + m.importe, 0);

  const cambiar = (campo: keyof Filtros) => (valor: string) =>
    setFiltros((previos) => ({ ...previos, [campo]: valor }));

  return (
    <>
      <Cabecera
        titulo="Movimientos"
        subtitulo={`${movimientos.length} movimiento${movimientos.length === 1 ? '' : 's'}`}
        accion={
          <BotonEnlace href="/movimientos/nuevo" tamano="sm">
            <Plus className="h-4 w-4" aria-hidden />
            Nuevo
          </BotonEnlace>
        }
      />

      <div className="flex flex-col gap-4 px-4 py-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAbierto((v) => !v)}
            aria-expanded={abierto}
            className={cx(
              'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[13px] font-semibold transition-colors',
              activos > 0
                ? 'border-[var(--color-marca)] bg-[var(--color-marca-suave)] text-[var(--color-marca)]'
                : 'border-[var(--color-borde)] bg-[var(--color-panel)] text-[var(--color-texto-suave)]',
            )}
          >
            <Filter className="h-4 w-4" aria-hidden />
            Filtros
            {activos > 0 ? (
              <span className="ml-0.5 rounded-full bg-[var(--color-marca)] px-1.5 text-[11px] text-white">
                {activos}
              </span>
            ) : null}
          </button>

          {activos > 0 ? (
            <button
              type="button"
              onClick={() => setFiltros(VACIOS)}
              className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--color-texto-suave)] hover:text-[var(--color-texto)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
              Limpiar
            </button>
          ) : null}
        </div>

        {abierto ? (
          <div className="tarjeta flex flex-col gap-3 p-4">
            <div>
              <label htmlFor="busqueda" className={ETIQUETA}>
                Buscar
              </label>
              <input
                id="busqueda"
                type="search"
                value={filtros.busqueda}
                onChange={(e) => cambiar('busqueda')(e.target.value)}
                placeholder="Concepto o comercio"
                className={CAMPO}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="desde" className={ETIQUETA}>
                  Desde
                </label>
                <input
                  id="desde"
                  type="date"
                  value={filtros.desde}
                  onChange={(e) => cambiar('desde')(e.target.value)}
                  className={CAMPO}
                />
              </div>
              <div>
                <label htmlFor="hasta" className={ETIQUETA}>
                  Hasta
                </label>
                <input
                  id="hasta"
                  type="date"
                  value={filtros.hasta}
                  onChange={(e) => cambiar('hasta')(e.target.value)}
                  className={CAMPO}
                />
              </div>
            </div>

            <div>
              <label htmlFor="cuenta" className={ETIQUETA}>
                Cuenta
              </label>
              <select
                id="cuenta"
                value={filtros.cuentaId}
                onChange={(e) => cambiar('cuentaId')(e.target.value)}
                className={CAMPO}
              >
                <option value="">Todas</option>
                {cuentas.map((cuenta) => (
                  <option key={cuenta.id} value={cuenta.id}>
                    {cuenta.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="categoria" className={ETIQUETA}>
                  Categoría
                </label>
                <select
                  id="categoria"
                  value={filtros.categoriaId}
                  onChange={(e) => cambiar('categoriaId')(e.target.value)}
                  className={CAMPO}
                >
                  <option value="">Todas</option>
                  {categorias.map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>
                      {categoria.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="tipo" className={ETIQUETA}>
                  Tipo
                </label>
                <select
                  id="tipo"
                  value={filtros.tipo}
                  onChange={(e) => cambiar('tipo')(e.target.value)}
                  className={CAMPO}
                >
                  <option value="">Todos</option>
                  <option value="GASTO">Gastos</option>
                  <option value="INGRESO">Ingresos</option>
                  <option value="TRANSFERENCIA">Traspasos</option>
                </select>
              </div>
            </div>

            <Boton variante="secundario" onClick={() => setAbierto(false)}>
              Ver resultados
            </Boton>
          </div>
        ) : null}

        {movimientos.length === 0 ? (
          <EstadoVacio
            titulo={activos > 0 ? 'Ningún movimiento con esos filtros' : 'Todavía no hay movimientos'}
            descripcion={
              activos > 0
                ? 'Prueba a ampliar el rango de fechas o a quitar algún filtro.'
                : 'Añade el primero a mano o importa el CSV de tu banco.'
            }
            icono={<ArrowLeftRight className="h-5 w-5" aria-hidden />}
            accion={
              activos > 0 ? (
                <Boton variante="secundario" onClick={() => setFiltros(VACIOS)}>
                  Quitar filtros
                </Boton>
              ) : (
                <BotonEnlace href="/movimientos/nuevo">Añadir movimiento</BotonEnlace>
              )
            }
          />
        ) : (
          <>
            {activos > 0 ? (
              <div className="tarjeta grid grid-cols-2 divide-x divide-[var(--color-borde)] p-0">
                <div className="px-4 py-3">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--color-texto-suave)]">
                    Gastos
                  </p>
                  <p className="cifras mt-0.5 font-semibold">{euros(sumaGastos)}</p>
                </div>
                <div className="px-4 py-3">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--color-texto-suave)]">
                    Ingresos
                  </p>
                  <p className="cifras mt-0.5 font-semibold text-[var(--color-ingreso)]">
                    {euros(sumaIngresos)}
                  </p>
                </div>
              </div>
            ) : null}

            <ListaMovimientos movimientos={movimientos.slice(0, 200)} base={base} />

            {movimientos.length > 200 ? (
              <p className="px-1 text-center text-xs text-[var(--color-texto-suave)]">
                Se muestran los 200 más recientes de {movimientos.length}.
              </p>
            ) : null}
          </>
        )}
      </div>
    </>
  );
}
