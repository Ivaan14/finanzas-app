import { LayoutGrid } from 'lucide-react';

import { Cabecera } from '@/components/cabecera';
import { BotonEnlace } from '@/components/ui/boton';
import { EstadoVacio } from '@/components/ui/estados';
import { datosPanel } from '@/lib/datos/panel';
import { capitalizar, fechaLarga } from '@/lib/formato';

import { Panel } from './panel';

export const metadata = { title: 'Panel · Finanzas' };
export const dynamic = 'force-dynamic';

export default async function PaginaPanel() {
  const datos = await datosPanel();

  return (
    <>
      <Cabecera titulo="Panel" subtitulo={capitalizar(fechaLarga(new Date()))} />

      {datos.hayDatos ? (
        <Panel datos={datos} />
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
