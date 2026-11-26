'use client';

import { RotateCcw } from 'lucide-react';

import { Boton } from '@/components/ui/boton';
import { EstadoError } from '@/components/ui/estados';

export default function ErrorGlobal({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const esBaseDeDatos = /database|connect|prisma|P10\d\d/i.test(error.message);

  return (
    <main className="mx-auto w-full max-w-lg px-4 py-10">
      <EstadoError
        titulo={esBaseDeDatos ? 'Sin conexión con la base de datos' : 'Algo ha fallado'}
        descripcion={
          esBaseDeDatos
            ? 'Revisa DATABASE_URL y que la base de datos esté levantada.'
            : error.message
        }
        accion={
          <Boton variante="secundario" onClick={reset}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            Reintentar
          </Boton>
        }
      />
    </main>
  );
}
