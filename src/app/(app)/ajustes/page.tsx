import { Cabecera } from '@/components/cabecera';
import { EstadoVacio } from '@/components/ui/estados';

export const dynamic = 'force-dynamic';

export default function PaginaAjustes() {
  return (
    <>
      <Cabecera titulo="Ajustes" />
      <div className="px-4 py-4">
        <EstadoVacio titulo="Pendiente" descripcion="Los ajustes llegan en la fase 6." />
      </div>
    </>
  );
}
