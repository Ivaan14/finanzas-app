'use client';

import { useRouter } from 'next/navigation';

import { Cabecera } from '@/components/cabecera';
import { BotonEnlace } from '@/components/ui/boton';
import { EstadoVacio } from '@/components/ui/estados';
import { useBaseDatos } from '@/lib/almacen/almacen';
import { crearMovimiento } from '@/lib/almacen/acciones';
import { listarCategorias, listarCuentas } from '@/lib/almacen/consultas';
import { aValorInputFecha } from '@/lib/fechas';

import { FormularioMovimiento } from '../formulario';

export default function PaginaNuevoMovimiento() {
  const base = useBaseDatos();
  const router = useRouter();
  const cuentas = listarCuentas(base, { soloActivas: true });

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
          cuentas={cuentas.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
          categorias={listarCategorias(base).map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
          huchas={base.huchas
            .filter((h) => !h.archivada)
            .map((h) => ({ valor: h.id, etiqueta: h.nombre }))}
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
          alGuardar={(datos) => {
            crearMovimiento(datos);
            router.push('/movimientos');
          }}
        />
      </div>
    </>
  );
}
