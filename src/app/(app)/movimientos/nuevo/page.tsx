import { Cabecera } from '@/components/cabecera';
import { BotonEnlace } from '@/components/ui/boton';
import { EstadoVacio } from '@/components/ui/estados';
import { listarCategorias } from '@/lib/datos/categorias';
import { listarCuentas } from '@/lib/datos/cuentas';
import { aValorInputFecha } from '@/lib/fechas';
import { prisma } from '@/lib/prisma';

import { crearMovimiento } from '../acciones';
import { FormularioMovimiento } from '../formulario';

export const metadata = { title: 'Nuevo movimiento · Finanzas' };
export const dynamic = 'force-dynamic';

export default async function PaginaNuevoMovimiento() {
  const [cuentas, categorias, huchas] = await Promise.all([
    listarCuentas({ soloActivas: true }),
    listarCategorias(),
    prisma.hucha.findMany({ where: { archivada: false }, orderBy: { creadaEn: 'asc' } }),
  ]);

  if (cuentas.length === 0) {
    return (
      <>
        <Cabecera titulo="Nuevo movimiento" volverA="/movimientos" />
        <div className="px-4 py-4">
          <EstadoVacio
            titulo="Necesitas una cuenta"
            descripcion="Crea al menos una cuenta antes de registrar movimientos."
            accion={<BotonEnlace href="/cuentas/nueva">Crear cuenta</BotonEnlace>}
          />
        </div>
      </>
    );
  }

  return (
    <>
      <Cabecera titulo="Nuevo movimiento" volverA="/movimientos" />
      <div className="px-4 py-4">
        <FormularioMovimiento
          accion={crearMovimiento}
          cuentas={cuentas.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
          categorias={categorias.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
          huchas={huchas.map((h) => ({ valor: h.id, etiqueta: h.nombre }))}
          valores={{
            tipo: 'GASTO',
            fecha: aValorInputFecha(new Date()),
            importe: '',
            concepto: '',
            cuentaId: cuentas[0]!.id,
            cuentaDestinoId: '',
            categoriaId: '',
            huchaId: '',
            notas: '',
          }}
        />
      </div>
    </>
  );
}
