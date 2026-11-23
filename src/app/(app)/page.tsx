import { Cabecera } from '@/components/cabecera';
import { BotonEnlace } from '@/components/ui/boton';
import { EstadoVacio } from '@/components/ui/estados';

export const dynamic = 'force-dynamic';

export default function PaginaPanel() {
  return (
    <>
      <Cabecera titulo="Panel" />
      <div className="px-4 py-4">
        <EstadoVacio
          titulo="Panel en construcción"
          descripcion="Los KPIs y los gráficos llegan en la fase 5."
          accion={<BotonEnlace href="/movimientos">Ver movimientos</BotonEnlace>}
        />
      </div>
    </>
  );
}
