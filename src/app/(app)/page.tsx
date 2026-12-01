'use client';

import { LayoutGrid } from 'lucide-react';

import { AvisoAlmacen } from '@/components/aviso-almacen';
import { Cabecera } from '@/components/cabecera';
import { BotonEnlace } from '@/components/ui/boton';
import { EstadoVacio } from '@/components/ui/estados';
import { useBaseDatos } from '@/lib/almacen/almacen';
import { capitalizar, fechaLarga } from '@/lib/formato';

import { Panel } from './panel';

export default function PaginaPanel() {
  const base = useBaseDatos();
  const hayDatos = base.cuentas.length > 0 || base.movimientos.length > 0;

  return (
    <>
      <Cabecera titulo="Panel" subtitulo={capitalizar(fechaLarga(new Date()))} />

      <div className="px-4 pt-4 empty:hidden">
        <AvisoAlmacen />
      </div>

      {hayDatos ? (
        <Panel base={base} />
      ) : (
        <div className="px-4 py-4">
          <EstadoVacio
            titulo="Aún no hay nada que enseñar"
            descripcion="Crea una cuenta y añade movimientos, o carga los datos de prueba desde Ajustes."
            icono={<LayoutGrid className="h-5 w-5" aria-hidden />}
            accion={<BotonEnlace href="/cuentas/nueva">Crear mi primera cuenta</BotonEnlace>}
          />
        </div>
      )}
    </>
  );
}
