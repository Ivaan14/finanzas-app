import { Tags } from 'lucide-react';

import { Cabecera } from '@/components/cabecera';
import { EstadoVacio } from '@/components/ui/estados';
import { TituloSeccion } from '@/components/ui/tarjeta';
import { listarCategorias } from '@/lib/datos/categorias';
import { prisma } from '@/lib/prisma';

import { crearRegla, reaplicarReglas, restaurarReglasBase } from './acciones';
import { AccionesReglas, FilaRegla, FormularioRegla } from './cliente';

export const metadata = { title: 'Reglas · Finanzas' };
export const dynamic = 'force-dynamic';

export default async function PaginaReglas() {
  const [reglas, categorias] = await Promise.all([
    prisma.reglaCategoria.findMany({
      orderBy: [{ prioridad: 'asc' }, { palabraClave: 'asc' }],
      include: { categoria: { select: { nombre: true, color: true, icono: true } } },
    }),
    listarCategorias(),
  ]);

  return (
    <>
      <Cabecera
        titulo="Reglas de categoría"
        subtitulo={`${reglas.length} regla${reglas.length === 1 ? '' : 's'}`}
        volverA="/ajustes"
      />

      <div className="flex flex-col gap-5 px-4 py-4">
        <p className="rounded-xl bg-[var(--color-marca-suave)] px-3.5 py-3 text-[13px] text-[var(--color-marca)]">
          Cada pago que entra por el webhook se compara con estas palabras. Gana la de prioridad más
          baja. Si no encaja ninguna, va a «Sin categoría».
        </p>

        <AccionesReglas restaurar={restaurarReglasBase} reaplicar={reaplicarReglas} />

        <section>
          <TituloSeccion>Nueva regla</TituloSeccion>
          <FormularioRegla
            accion={crearRegla}
            categorias={categorias.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
          />
        </section>

        <section>
          <TituloSeccion>Reglas activas</TituloSeccion>
          {reglas.length === 0 ? (
            <EstadoVacio
              titulo="Sin reglas"
              descripcion="Restaura las reglas por defecto o crea la primera."
              icono={<Tags className="h-5 w-5" aria-hidden />}
            />
          ) : (
            <ul className="tarjeta divide-y divide-[var(--color-borde)] overflow-hidden">
              {reglas.map((regla) => (
                <FilaRegla
                  key={regla.id}
                  regla={{
                    id: regla.id,
                    palabraClave: regla.palabraClave,
                    prioridad: regla.prioridad,
                    activa: regla.activa,
                    categoria: regla.categoria,
                  }}
                />
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
