import { Cabecera } from '@/components/cabecera';
import { listarCuentas } from '@/lib/datos/cuentas';

import { crearHucha } from '../acciones';
import { FormularioHucha } from '../formulario';

export const metadata = { title: 'Nueva hucha · Finanzas' };
export const dynamic = 'force-dynamic';

export default async function PaginaNuevaHucha() {
  const cuentas = await listarCuentas({ soloActivas: true });

  return (
    <>
      <Cabecera titulo="Nueva hucha" volverA="/huchas" />
      <div className="px-4 py-4">
        <FormularioHucha
          accion={crearHucha}
          cuentas={cuentas.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
        />
      </div>
    </>
  );
}
