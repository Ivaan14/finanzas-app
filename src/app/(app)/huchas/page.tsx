import { PiggyBank, Plus, Star } from 'lucide-react';
import Link from 'next/link';

import { Cabecera } from '@/components/cabecera';
import { BarraProgreso } from '@/components/barra-progreso';
import { BotonEnlace } from '@/components/ui/boton';
import { EstadoVacio } from '@/components/ui/estados';
import { CERO } from '@/lib/dinero';
import { euros, fecha as formatearFecha, porcentaje } from '@/lib/formato';
import { listarHuchas } from '@/lib/motor/huchas';

export const metadata = { title: 'Huchas · Finanzas' };
export const dynamic = 'force-dynamic';

export default async function PaginaHuchas() {
  const huchas = await listarHuchas();
  const ahorrado = huchas.reduce((acc, h) => acc.plus(h.saldo), CERO);
  const metas = huchas.reduce((acc, h) => acc.plus(h.importeMeta), CERO);

  return (
    <>
      <Cabecera
        titulo="Huchas"
        subtitulo={huchas.length > 0 ? `${euros(ahorrado)} de ${euros(metas)}` : undefined}
        accion={
          <BotonEnlace href="/huchas/nueva" tamano="sm">
            <Plus className="h-4 w-4" aria-hidden />
            Nueva
          </BotonEnlace>
        }
      />

      <div className="flex flex-col gap-3 px-4 py-4">
        {huchas.length === 0 ? (
          <EstadoVacio
            titulo="Todavía no tienes huchas"
            descripcion="Crea una meta de ahorro y la app calcula cuánto meter cada mes."
            icono={<PiggyBank className="h-5 w-5" aria-hidden />}
            accion={<BotonEnlace href="/huchas/nueva">Crear hucha</BotonEnlace>}
          />
        ) : (
          huchas.map((hucha) => (
            <Link
              key={hucha.id}
              href={`/huchas/${hucha.id}`}
              className="tarjeta block p-4 transition-colors hover:bg-[var(--color-panel-suave)]"
            >
              <div className="mb-2.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <span className="truncate">{hucha.nombre}</span>
                    {hucha.esPrincipal ? (
                      <Star
                        className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400"
                        aria-label="Hucha principal"
                      />
                    ) : null}
                  </p>
                  <p className="text-xs text-[var(--color-texto-suave)]">
                    {hucha.fechaObjetivo
                      ? `Para el ${formatearFecha(hucha.fechaObjetivo)}`
                      : 'Sin fecha objetivo'}
                  </p>
                </div>
                <p className="cifras shrink-0 text-right">
                  <span className="block font-bold">{euros(hucha.saldo)}</span>
                  <span className="block text-xs text-[var(--color-texto-suave)]">
                    de {euros(hucha.importeMeta)}
                  </span>
                </p>
              </div>

              <BarraProgreso
                valor={hucha.progreso}
                color={hucha.color}
                etiqueta={`Progreso de ${hucha.nombre}`}
              />

              <div className="mt-2 flex items-center justify-between gap-3 text-xs">
                <span className="font-medium" style={{ color: hucha.color }}>
                  {porcentaje(hucha.progreso)}
                </span>
                {hucha.completada ? (
                  <span className="font-medium text-[var(--color-ingreso)]">¡Meta cumplida!</span>
                ) : hucha.aportacionSugerida ? (
                  <span className="text-[var(--color-texto-suave)]">
                    {euros(hucha.aportacionSugerida)}/mes ({hucha.mesesRestantes} meses)
                  </span>
                ) : (
                  <span className="text-[var(--color-texto-suave)]">
                    Faltan {euros(hucha.restante)}
                  </span>
                )}
              </div>
            </Link>
          ))
        )}
      </div>
    </>
  );
}
