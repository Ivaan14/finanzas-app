'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

import { BarraProgreso } from '@/components/barra-progreso';
import { Cabecera } from '@/components/cabecera';
import { ListaMovimientos } from '@/components/lista-movimientos';
import { BotonEnlace } from '@/components/ui/boton';
import { Cargando, EstadoVacio } from '@/components/ui/estados';
import { TituloSeccion } from '@/components/ui/tarjeta';
import { useBaseDatos } from '@/lib/almacen/almacen';
import { borrarHucha, editarHucha, moverEnHucha } from '@/lib/almacen/acciones';
import { listarCuentas } from '@/lib/almacen/consultas';
import { aTextoImporte } from '@/lib/dinero';
import { euros, fecha as formatearFecha, porcentaje } from '@/lib/formato';
import { huchaPorId } from '@/lib/motor/huchas';

import { FormularioAportacion, FormularioHucha } from '../formulario';

function Contenido() {
  const base = useBaseDatos();
  const router = useRouter();
  const id = useSearchParams().get('id') ?? '';
  const hucha = huchaPorId(base, id);

  if (!hucha) {
    return (
      <>
        <Cabecera titulo="Hucha" volverA="/huchas" />
        <div className="px-4 py-4">
          <EstadoVacio
            titulo="Esta hucha ya no existe"
            accion={<BotonEnlace href="/huchas">Ver huchas</BotonEnlace>}
          />
        </div>
      </>
    );
  }

  const cuentas = listarCuentas(base, { soloActivas: true });
  const movimientos = base.movimientos
    .filter((movimiento) => movimiento.huchaId === hucha.id)
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, 20);

  return (
    <>
      <Cabecera
        titulo={hucha.nombre}
        subtitulo={
          hucha.fechaObjetivo
            ? `Meta para el ${formatearFecha(hucha.fechaObjetivo)}`
            : 'Sin fecha objetivo'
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
              cuentas={cuentas
                .filter((cuenta) => cuenta.id !== hucha.cuentaId)
                .map((cuenta) => ({ valor: cuenta.id, etiqueta: cuenta.nombre }))}
              alMover={(datos) => {
                const salida = moverEnHucha({ ...datos, huchaId: hucha.id });
                return salida.ok ? null : salida.error;
              }}
            />
          ) : (
            <p className="rounded-xl bg-[var(--color-aviso-fondo)] px-3.5 py-3 text-sm text-[var(--color-aviso-texto)]">
              Asigna una cuenta a la hucha para poder aportar o retirar dinero.
            </p>
          )}
        </section>

        <section>
          <TituloSeccion>Movimientos de la hucha</TituloSeccion>
          {movimientos.length === 0 ? (
            <EstadoVacio titulo="Sin movimientos" descripcion="Aún no has metido nada aquí." />
          ) : (
            <ListaMovimientos movimientos={movimientos} base={base} agrupar={false} />
          )}
        </section>

        <section>
          <TituloSeccion>Ajustes de la hucha</TituloSeccion>
          <FormularioHucha
            mostrarArchivada
            cuentas={listarCuentas(base).map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
            valores={{
              nombre: hucha.nombre,
              importeMeta: aTextoImporte(hucha.importeMeta),
              fechaObjetivo: hucha.fechaObjetivo ? hucha.fechaObjetivo.slice(0, 10) : '',
              cuentaId: hucha.cuentaId ?? '',
              color: hucha.color,
              esPrincipal: hucha.esPrincipal,
              archivada: hucha.archivada,
            }}
            alGuardar={(datos) => {
              editarHucha(hucha.id, datos);
              router.push('/huchas');
            }}
            alBorrar={() => {
              borrarHucha(hucha.id);
              router.push('/huchas');
            }}
          />
        </section>
      </div>
    </>
  );
}

export default function PaginaHucha() {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido />
    </Suspense>
  );
}
