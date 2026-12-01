'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

import { Cabecera } from '@/components/cabecera';
import { BotonEnlace } from '@/components/ui/boton';
import { Cargando, EstadoVacio } from '@/components/ui/estados';
import { useBaseDatos } from '@/lib/almacen/almacen';
import { borrarMovimiento, editarMovimiento } from '@/lib/almacen/acciones';
import { listarCategorias, listarCuentas, movimientoPorId } from '@/lib/almacen/consultas';
import { aTextoImporte } from '@/lib/dinero';
import { aValorInputFecha } from '@/lib/fechas';

import { FormularioMovimiento } from '../formulario';

const ETIQUETA_ORIGEN = {
  MANUAL: 'añadido a mano',
  CSV: 'importado de CSV',
  RECURRENTE: 'gasto recurrente',
  REDONDEO: 'redondeo automático',
  DEMO: 'dato de prueba',
} as const;

function Contenido() {
  const base = useBaseDatos();
  const router = useRouter();
  const id = useSearchParams().get('id') ?? '';
  const movimiento = movimientoPorId(base, id);

  if (!movimiento) {
    return (
      <>
        <Cabecera titulo="Movimiento" volverA="/movimientos" />
        <div className="px-4 py-4">
          <EstadoVacio
            titulo="Este movimiento ya no existe"
            descripcion="Puede que lo hayas borrado."
            accion={<BotonEnlace href="/movimientos">Ver movimientos</BotonEnlace>}
          />
        </div>
      </>
    );
  }

  return (
    <>
      <Cabecera
        titulo={movimiento.concepto}
        subtitulo={`Movimiento ${ETIQUETA_ORIGEN[movimiento.origen]}`}
        volverA="/movimientos"
      />
      <div className="px-4 py-4">
        <FormularioMovimiento
          cuentas={listarCuentas(base).map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
          categorias={listarCategorias(base).map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
          huchas={base.huchas
            .filter((h) => !h.archivada)
            .map((h) => ({ valor: h.id, etiqueta: h.nombre }))}
          valores={{
            tipo: movimiento.tipo,
            fecha: aValorInputFecha(new Date(movimiento.fecha)),
            importe: aTextoImporte(movimiento.importe),
            concepto: movimiento.concepto,
            cuentaId: movimiento.cuentaId,
            cuentaDestinoId: movimiento.cuentaDestinoId ?? '',
            categoriaId: movimiento.categoriaId ?? '',
            huchaId: movimiento.huchaId ?? '',
            notas: movimiento.notas ?? '',
          }}
          alGuardar={(datos) => {
            editarMovimiento(movimiento.id, datos);
            router.push('/movimientos');
          }}
          alBorrar={() => {
            borrarMovimiento(movimiento.id);
            router.push('/movimientos');
          }}
        />
      </div>
    </>
  );
}

export default function PaginaEditarMovimiento() {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido />
    </Suspense>
  );
}
