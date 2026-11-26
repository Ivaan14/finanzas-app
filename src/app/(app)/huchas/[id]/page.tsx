import { notFound } from 'next/navigation';

import { Cabecera } from '@/components/cabecera';
import { BarraProgreso } from '@/components/barra-progreso';
import { ListaMovimientos } from '@/components/lista-movimientos';
import { EstadoVacio } from '@/components/ui/estados';
import { TituloSeccion } from '@/components/ui/tarjeta';
import { listarCuentas } from '@/lib/datos/cuentas';
import { INCLUIR_RELACIONES } from '@/lib/datos/movimientos';
import { euros, fecha as formatearFecha, porcentaje } from '@/lib/formato';
import { obtenerHucha } from '@/lib/motor/huchas';
import { prisma } from '@/lib/prisma';

import { aportarAHucha, borrarHucha, editarHucha } from '../acciones';
import { FormularioAportacion, FormularioHucha } from '../formulario';

export const dynamic = 'force-dynamic';

export default async function PaginaHucha({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [hucha, cuentas, movimientos] = await Promise.all([
    obtenerHucha(id),
    listarCuentas({ soloActivas: true }),
    prisma.movimiento.findMany({
      where: { huchaId: id },
      include: INCLUIR_RELACIONES,
      orderBy: { fecha: 'desc' },
      take: 20,
    }),
  ]);

  if (!hucha) notFound();

  const opcionesCuenta = cuentas
    .filter((c) => c.id !== hucha.cuentaId)
    .map((c) => ({ valor: c.id, etiqueta: c.nombre }));

  return (
    <>
      <Cabecera
        titulo={hucha.nombre}
        subtitulo={
          hucha.fechaObjetivo ? `Meta para el ${formatearFecha(hucha.fechaObjetivo)}` : 'Sin fecha objetivo'
        }
        volverA="/huchas"
      />

      <div className="flex flex-col gap-5 px-4 py-4">
        <div className="tarjeta p-4">
          <div className="mb-2 flex items-end justify-between gap-3">
            <p className="cifras text-[26px] font-bold leading-none">{euros(hucha.saldo)}</p>
            <p className="cifras text-sm text-[var(--color-texto-suave)]">
              de {euros(hucha.importeMeta)}
            </p>
          </div>
          <BarraProgreso valor={hucha.progreso} color={hucha.color} alto="h-3" />
          <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-[var(--color-texto-suave)]">
                Progreso
              </p>
              <p className="cifras text-sm font-semibold">{porcentaje(hucha.progreso)}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-[var(--color-texto-suave)]">
                Falta
              </p>
              <p className="cifras text-sm font-semibold">{euros(hucha.restante)}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-[var(--color-texto-suave)]">
                Al mes
              </p>
              <p className="cifras text-sm font-semibold">
                {hucha.aportacionSugerida ? euros(hucha.aportacionSugerida) : '—'}
              </p>
            </div>
          </div>
        </div>

        <section>
          <TituloSeccion>Mover dinero</TituloSeccion>
          {hucha.cuentaId ? (
            <FormularioAportacion
              accion={aportarAHucha.bind(null, id)}
              cuentas={opcionesCuenta}
            />
          ) : (
            <p className="rounded-xl bg-amber-50 px-3.5 py-3 text-sm text-amber-800">
              Asigna una cuenta a la hucha para poder aportar o retirar dinero.
            </p>
          )}
        </section>

        <section>
          <TituloSeccion>Movimientos de la hucha</TituloSeccion>
          {movimientos.length === 0 ? (
            <EstadoVacio titulo="Sin movimientos" descripcion="Aún no has metido nada aquí." />
          ) : (
            <ListaMovimientos movimientos={movimientos} agrupar={false} />
          )}
        </section>

        <section>
          <TituloSeccion>Ajustes de la hucha</TituloSeccion>
          <FormularioHucha
            accion={editarHucha.bind(null, id)}
            accionBorrar={borrarHucha.bind(null, id)}
            cuentas={cuentas.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
            valores={{
              nombre: hucha.nombre,
              importeMeta: hucha.importeMeta.toFixed(2).replace('.', ','),
              fechaObjetivo: hucha.fechaObjetivo
                ? hucha.fechaObjetivo.toISOString().slice(0, 10)
                : '',
              cuentaId: hucha.cuentaId ?? '',
              color: hucha.color,
              esPrincipal: hucha.esPrincipal,
              archivada: hucha.archivada,
            }}
          />
        </section>
      </div>
    </>
  );
}
