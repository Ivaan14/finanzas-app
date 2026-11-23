import { ArrowLeftRight, Plus } from 'lucide-react';
import Link from 'next/link';
import type { TipoMovimiento } from '@prisma/client';

import { Cabecera } from '@/components/cabecera';
import { ListaMovimientos } from '@/components/lista-movimientos';
import { BotonEnlace } from '@/components/ui/boton';
import { EstadoVacio } from '@/components/ui/estados';
import { listarCategorias } from '@/lib/datos/categorias';
import { listarCuentas } from '@/lib/datos/cuentas';
import { listarMovimientos, type FiltrosMovimientos } from '@/lib/datos/movimientos';
import { desdeValorInputFecha } from '@/lib/fechas';
import { euros } from '@/lib/formato';
import { CERO } from '@/lib/dinero';

import { Filtros } from './filtros';

export const metadata = { title: 'Movimientos · Finanzas' };
export const dynamic = 'force-dynamic';

const TIPOS: TipoMovimiento[] = ['GASTO', 'INGRESO', 'TRANSFERENCIA'];

type Parametros = {
  desde?: string;
  hasta?: string;
  cuenta?: string;
  categoria?: string;
  tipo?: string;
  q?: string;
  pagina?: string;
};

export default async function PaginaMovimientos({
  searchParams,
}: {
  searchParams: Promise<Parametros>;
}) {
  const parametros = await searchParams;
  const pagina = Math.max(1, Number(parametros.pagina ?? '1') || 1);

  const tipo = TIPOS.find((t) => t === parametros.tipo);
  const filtros: FiltrosMovimientos = {
    ...(parametros.desde ? { desde: desdeValorInputFecha(parametros.desde) ?? undefined } : {}),
    ...(parametros.hasta ? { hasta: desdeValorInputFecha(parametros.hasta) ?? undefined } : {}),
    ...(parametros.cuenta ? { cuentaId: parametros.cuenta } : {}),
    ...(parametros.categoria ? { categoriaId: parametros.categoria } : {}),
    ...(tipo ? { tipo } : {}),
    ...(parametros.q ? { busqueda: parametros.q } : {}),
  };

  const [{ movimientos, total, paginas }, cuentas, categorias] = await Promise.all([
    listarMovimientos(filtros, { pagina, porPagina: 50 }),
    listarCuentas(),
    listarCategorias(),
  ]);

  const activos = Object.keys(filtros).length;

  const sumaGastos = movimientos
    .filter((m) => m.tipo === 'GASTO')
    .reduce((acc, m) => acc.plus(m.importe), CERO);
  const sumaIngresos = movimientos
    .filter((m) => m.tipo === 'INGRESO')
    .reduce((acc, m) => acc.plus(m.importe), CERO);

  const consulta = new URLSearchParams(
    Object.entries(parametros).filter(([clave, valor]) => clave !== 'pagina' && valor) as [
      string,
      string,
    ][],
  );
  const enlacePagina = (n: number) => {
    const copia = new URLSearchParams(consulta);
    if (n > 1) copia.set('pagina', String(n));
    const cadena = copia.toString();
    return cadena ? `/movimientos?${cadena}` : '/movimientos';
  };

  return (
    <>
      <Cabecera
        titulo="Movimientos"
        subtitulo={`${total} movimiento${total === 1 ? '' : 's'}`}
        accion={
          <BotonEnlace href="/movimientos/nuevo" tamano="sm">
            <Plus className="h-4 w-4" aria-hidden />
            Nuevo
          </BotonEnlace>
        }
      />

      <div className="flex flex-col gap-4 px-4 py-4">
        <Filtros
          valores={{
            desde: parametros.desde ?? '',
            hasta: parametros.hasta ?? '',
            cuenta: parametros.cuenta ?? '',
            categoria: parametros.categoria ?? '',
            tipo: parametros.tipo ?? '',
            q: parametros.q ?? '',
          }}
          cuentas={cuentas.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
          categorias={categorias.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
          activos={activos}
        />

        {movimientos.length === 0 ? (
          <EstadoVacio
            titulo={activos > 0 ? 'Ningún movimiento con esos filtros' : 'Todavía no hay movimientos'}
            descripcion={
              activos > 0
                ? 'Prueba a ampliar el rango de fechas o a quitar algún filtro.'
                : 'Añade el primero a mano, importa un CSV o configura el webhook de Apple Pay.'
            }
            icono={<ArrowLeftRight className="h-5 w-5" aria-hidden />}
            accion={
              activos > 0 ? (
                <BotonEnlace href="/movimientos" variante="secundario">
                  Quitar filtros
                </BotonEnlace>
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
                    Gastos (página)
                  </p>
                  <p className="cifras mt-0.5 font-semibold">{euros(sumaGastos)}</p>
                </div>
                <div className="px-4 py-3">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--color-texto-suave)]">
                    Ingresos (página)
                  </p>
                  <p className="cifras mt-0.5 font-semibold text-[var(--color-ingreso)]">
                    {euros(sumaIngresos)}
                  </p>
                </div>
              </div>
            ) : null}

            <ListaMovimientos movimientos={movimientos} />

            {paginas > 1 ? (
              <nav className="flex items-center justify-between gap-3 pt-1" aria-label="Paginación">
                {pagina > 1 ? (
                  <Link
                    href={enlacePagina(pagina - 1)}
                    className="rounded-xl border border-[var(--color-borde)] bg-[var(--color-panel)] px-3.5 py-2 text-sm font-medium"
                  >
                    Anterior
                  </Link>
                ) : (
                  <span />
                )}
                <span className="text-xs text-[var(--color-texto-suave)]">
                  Página {pagina} de {paginas}
                </span>
                {pagina < paginas ? (
                  <Link
                    href={enlacePagina(pagina + 1)}
                    className="rounded-xl border border-[var(--color-borde)] bg-[var(--color-panel)] px-3.5 py-2 text-sm font-medium"
                  >
                    Siguiente
                  </Link>
                ) : (
                  <span />
                )}
              </nav>
            ) : null}
          </>
        )}
      </div>
    </>
  );
}
