import { notFound } from 'next/navigation';

import { Cabecera } from '@/components/cabecera';
import { obtenerCuenta } from '@/lib/datos/cuentas';

import { borrarCuenta, editarCuenta } from '../acciones';
import { FormularioCuenta } from '../formulario';

export const dynamic = 'force-dynamic';

export default async function PaginaEditarCuenta({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cuenta = await obtenerCuenta(id);
  if (!cuenta) notFound();

  return (
    <>
      <Cabecera titulo={cuenta.nombre} subtitulo="Editar cuenta" volverA="/cuentas" />
      <div className="px-4 py-4">
        <FormularioCuenta
          accion={editarCuenta.bind(null, id)}
          accionBorrar={borrarCuenta.bind(null, id)}
          valores={{
            nombre: cuenta.nombre,
            tipo: cuenta.tipo,
            saldoInicial: cuenta.saldoInicial.toFixed(2).replace('.', ','),
            aliasTarjeta: cuenta.aliasTarjeta ?? '',
            color: cuenta.color,
            activa: cuenta.activa,
            esDefectoPago: cuenta.esDefectoPago,
          }}
        />
      </div>
    </>
  );
}
