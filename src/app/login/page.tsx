import { Wallet } from 'lucide-react';

import { FormularioLogin } from './formulario';

export const metadata = { title: 'Entrar · Finanzas' };

export default async function PaginaLogin({
  searchParams,
}: {
  searchParams: Promise<{ volver?: string }>;
}) {
  const { volver } = await searchParams;

  return (
    <main className="flex min-h-dvh flex-col justify-center px-5 py-10">
      <div className="mx-auto w-full max-w-sm">
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-marca)] text-white shadow-lg shadow-indigo-200">
            <Wallet className="h-7 w-7" aria-hidden />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Finanzas</h1>
          <p className="mt-1 text-sm text-[var(--color-texto-suave)]">
            Acceso privado. Solo tú.
          </p>
        </div>

        <div className="tarjeta p-5">
          <FormularioLogin volver={volver} />
        </div>

        <p className="mt-6 text-center text-xs text-[var(--color-texto-suave)]">
          Los datos se guardan en tu propia base de datos.
        </p>
      </div>
    </main>
  );
}
