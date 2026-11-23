import { CalendarClock } from 'lucide-react';

import { Cabecera } from '@/components/cabecera';
import { EstadoVacio } from '@/components/ui/estados';
import { TituloSeccion } from '@/components/ui/tarjeta';
import { listarCategorias } from '@/lib/datos/categorias';
import { listarCuentas } from '@/lib/datos/cuentas';
import { euros } from '@/lib/formato';
import { prisma } from '@/lib/prisma';

import { crearRecurrente } from './acciones';
import { FilaRecurrente, FormularioRecurrente } from './cliente';

export const metadata = { title: 'Gastos recurrentes · Finanzas' };
export const dynamic = 'force-dynamic';

export default async function PaginaRecurrentes() {
  const [recurrentes, cuentas, categorias] = await Promise.all([
    prisma.gastoRecurrente.findMany({
      orderBy: [{ diaDelMes: 'asc' }, { nombre: 'asc' }],
      include: { cuenta: { select: { nombre: true } } },
    }),
    listarCuentas({ soloActivas: true }),
    listarCategorias(),
  ]);

  return (
    <>
      <Cabecera
        titulo="Gastos recurrentes"
        subtitulo="Lo que se repite cada mes"
        volverA="/ajustes"
      />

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
                <FilaRecurrente
                  key={recurrente.id}
                  recurrente={{
                    id: recurrente.id,
                    nombre: recurrente.nombre,
                    importe: euros(recurrente.importe),
                    diaDelMes: recurrente.diaDelMes,
                    tipo: recurrente.tipo,
                    activo: recurrente.activo,
                    cuenta: recurrente.cuenta.nombre,
                  }}
                />
              ))}
            </ul>
          )}
        </section>

        <section>
          <TituloSeccion>Añadir recurrente</TituloSeccion>
          <FormularioRecurrente
            accion={crearRecurrente}
            cuentas={cuentas.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
            categorias={categorias.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
          />
        </section>
      </div>
    </>
  );
}
