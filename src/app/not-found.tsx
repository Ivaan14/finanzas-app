'use client';

import Link from 'next/link';

import { EstadoVacio } from '@/components/ui/estados';
import { BOTON_BASE, BOTON_TAMANO, BOTON_VARIANTE } from '@/components/ui/estilos';

export default function NoEncontrado() {
  return (
    <main className="mx-auto w-full max-w-lg px-4 py-10">
      <EstadoVacio
        titulo="Página no encontrada"
        descripcion="El enlace no existe o se ha movido."
        accion={
          <Link
            href="/"
            className={`${BOTON_BASE} ${BOTON_VARIANTE.principal} ${BOTON_TAMANO.md}`}
          >
            Ir al panel
          </Link>
        }
      />
    </main>
  );
}
