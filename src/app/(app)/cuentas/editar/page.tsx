'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

import { Cabecera } from '@/components/cabecera';
import { BotonEnlace } from '@/components/ui/boton';
import { Cargando, EstadoVacio } from '@/components/ui/estados';
import { useBaseDatos } from '@/lib/almacen/almacen';
import { borrarCuenta, contarMovimientosDeCuenta, editarCuenta } from '@/lib/almacen/acciones';
import { cuentaPorId } from '@/lib/almacen/consultas';
import { aTextoImporte } from '@/lib/dinero';

import { FormularioCuenta } from '../formulario';

function Contenido() {
  const base = useBaseDatos();
  const router = useRouter();
  const id = useSearchParams().get('id') ?? '';
  const cuenta = cuentaPorId(base, id);

  if (!cuenta) {
    return (
      <>
        <Cabecera titulo="Cuenta" volverA="/cuentas" />
        <div className="px-4 py-4">
          <EstadoVacio
            titulo="Esta cuenta ya no existe"
            accion={<BotonEnlace href="/cuentas">Ver cuentas</BotonEnlace>}
          />
        </div>
      </>
    );
  }

  const movimientos = contarMovimientosDeCuenta(cuenta.id);

  return (
    <>
      <Cabecera titulo={cuenta.nombre} subtitulo="Editar cuenta" volverA="/cuentas" />
      <div className="px-4 py-4">
        <FormularioCuenta
          valores={{
            nombre: cuenta.nombre,
            tipo: cuenta.tipo,
            saldoInicial: aTextoImporte(cuenta.saldoInicial),
            color: cuenta.color,
            activa: cuenta.activa,
          }}
          avisoBorrado={
            movimientos > 0
              ? `Esta cuenta tiene ${movimientos} movimiento${movimientos === 1 ? '' : 's'}. Si la borras, se borran también. ¿Seguro?`
              : undefined
          }
          alGuardar={(datos) => {
            editarCuenta(cuenta.id, datos);
            router.push('/cuentas');
          }}
          alBorrar={() => {
            borrarCuenta(cuenta.id);
            router.push('/cuentas');
          }}
        />
      </div>
    </>
  );
}

export default function PaginaEditarCuenta() {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido />
    </Suspense>
  );
}
