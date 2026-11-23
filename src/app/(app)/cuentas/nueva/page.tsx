import { Cabecera } from '@/components/cabecera';

import { crearCuenta } from '../acciones';
import { FormularioCuenta } from '../formulario';

export const metadata = { title: 'Nueva cuenta · Finanzas' };

export default function PaginaNuevaCuenta() {
  return (
    <>
      <Cabecera titulo="Nueva cuenta" volverA="/cuentas" />
      <div className="px-4 py-4">
        <FormularioCuenta accion={crearCuenta} />
      </div>
    </>
  );
}
