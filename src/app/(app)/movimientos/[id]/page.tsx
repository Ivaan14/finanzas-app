import { notFound } from 'next/navigation';

import { Cabecera } from '@/components/cabecera';
import { listarCategorias } from '@/lib/datos/categorias';
import { listarCuentas } from '@/lib/datos/cuentas';
import { obtenerMovimiento } from '@/lib/datos/movimientos';
import { aValorInputFecha } from '@/lib/fechas';
import { prisma } from '@/lib/prisma';

import { borrarMovimiento, editarMovimiento } from '../acciones';
import { FormularioMovimiento } from '../formulario';

export const dynamic = 'force-dynamic';

const ETIQUETA_ORIGEN = {
  MANUAL: 'añadido a mano',
  WEBHOOK: 'desde Apple Pay',
  CSV: 'importado de CSV',
  RECURRENTE: 'gasto recurrente',
  REDONDEO: 'redondeo automático',
  SEED: 'dato de prueba',
} as const;

export default async function PaginaEditarMovimiento({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [movimiento, cuentas, categorias, huchas] = await Promise.all([
    obtenerMovimiento(id),
    listarCuentas(),
    listarCategorias(),
    prisma.hucha.findMany({ where: { archivada: false }, orderBy: { creadaEn: 'asc' } }),
  ]);

  if (!movimiento) notFound();

  return (
    <>
      <Cabecera
        titulo={movimiento.concepto}
        subtitulo={`Movimiento ${ETIQUETA_ORIGEN[movimiento.origen]}`}
        volverA="/movimientos"
      />
      <div className="px-4 py-4">
        <FormularioMovimiento
          accion={editarMovimiento.bind(null, id)}
          accionBorrar={borrarMovimiento.bind(null, id)}
          cuentas={cuentas.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
          categorias={categorias.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
          huchas={huchas.map((h) => ({ valor: h.id, etiqueta: h.nombre }))}
          valores={{
            tipo: movimiento.tipo,
            fecha: aValorInputFecha(movimiento.fecha),
            importe: movimiento.importe.toFixed(2).replace('.', ','),
            concepto: movimiento.concepto,
            cuentaId: movimiento.cuentaId,
            cuentaDestinoId: movimiento.cuentaDestinoId ?? '',
            categoriaId: movimiento.categoriaId ?? '',
            huchaId: movimiento.huchaId ?? '',
            notas: movimiento.notas ?? '',
          }}
        />
      </div>
    </>
  );
}
