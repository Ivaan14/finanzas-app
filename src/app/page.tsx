import { requerirSesion } from '@/lib/auth';

export default async function PaginaInicio() {
  await requerirSesion();

  return (
    <main className="px-4 py-6">
      <h1 className="text-xl font-bold">Panel</h1>
      <p className="mt-2 text-sm text-[var(--color-texto-suave)]">
        Fase 1 lista: base de datos y acceso. El panel llega en la fase 5.
      </p>
    </main>
  );
}
