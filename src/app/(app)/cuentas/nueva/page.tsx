'use client';

import { useRouter } from 'next/navigation';

import { Cabecera } from '@/components/cabecera';
import { crearCuenta } from '@/lib/almacen/acciones';

import { FormularioCuenta } from '../formulario';

export default function PaginaNuevaCuenta() {
  const router = useRouter();

  return (
    <>
      <Cabecera titulo="Nueva cuenta" volverA="/cuentas" />
      <div className="px-4 py-4">
        <FormularioCuenta
          valores={{
            nombre: '',
            tipo: 'CORRIENTE',
            saldoInicial: '0,00',
            color: '#0284c7',
            activa: true,
          }}
          alGuardar={(datos) => {
            crearCuenta(datos);
            router.push('/cuentas');
          }}
        />
      </div>
    </>
  );
}
