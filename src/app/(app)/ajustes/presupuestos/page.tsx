import { Cabecera } from '@/components/cabecera';
import { TituloSeccion } from '@/components/ui/tarjeta';
import { anioMes } from '@/lib/fechas';
import { capitalizar, mesLargo } from '@/lib/formato';
import { prisma } from '@/lib/prisma';

import { guardarObjetivoAhorro, guardarPresupuestos } from './acciones';
import { FormularioObjetivo, FormularioPresupuestos } from './cliente';

export const metadata = { title: 'Presupuestos · Finanzas' };
export const dynamic = 'force-dynamic';

export default async function PaginaPresupuestos() {
  const { anio, mes } = anioMes();

  const [categorias, presupuestos, objetivo] = await Promise.all([
    prisma.categoria.findMany({
      where: { tipo: 'GASTO', esSinCategoria: false },
      orderBy: [{ orden: 'asc' }, { nombre: 'asc' }],
    }),
    prisma.presupuesto.findMany(),
    prisma.objetivoAhorroMensual.findUnique({ where: { anio_mes: { anio, mes } } }),
  ]);

  const porCategoria = new Map(presupuestos.map((p) => [p.categoriaId, p.importeMensual]));

  return (
    <>
      <Cabecera titulo="Presupuestos" subtitulo="Límite mensual por categoría" volverA="/ajustes" />

      <div className="flex flex-col gap-5 px-4 py-4">
        <section>
          <TituloSeccion>Objetivo de ahorro</TituloSeccion>
          <FormularioObjetivo
            accion={guardarObjetivoAhorro}
            valorInicial={objetivo ? objetivo.importe.toFixed(2).replace('.', ',') : ''}
            mes={capitalizar(mesLargo(anio, mes))}
          />
        </section>

        <section>
          <TituloSeccion>Presupuesto por categoría</TituloSeccion>
          <FormularioPresupuestos
            accion={guardarPresupuestos}
            categorias={categorias.map((c) => ({
              id: c.id,
              nombre: c.nombre,
              color: c.color,
              icono: c.icono,
              importe: porCategoria.get(c.id)?.toFixed(2).replace('.', ',') ?? '',
            }))}
          />
        </section>

        <p className="px-1 text-xs text-[var(--color-texto-suave)]">
          Deja una categoría vacía para no ponerle límite. Si el consumo va más de 20 puntos por
          encima del mes transcurrido, salta una alerta en el panel.
        </p>
      </div>
    </>
  );
}
