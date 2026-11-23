import { Cabecera } from '@/components/cabecera';
import { EstadoVacio } from '@/components/ui/estados';

export const dynamic = 'force-dynamic';

export default function PaginaHuchas() {
  return (
    <>
      <Cabecera titulo="Huchas" />
      <div className="px-4 py-4">
        <EstadoVacio titulo="Pendiente" descripcion="Las huchas llegan en la fase 4." />
      </div>
    </>
  );
}
