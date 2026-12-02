'use client';

import { RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';

/**
 * Registra el service worker y, cuando entra una versión nueva, ofrece
 * recargar. Sin este aviso, una app instalada puede quedarse meses con
 * una versión antigua sin que el usuario lo sepa.
 */
export function RegistrarSW() {
  const [hayVersionNueva, setHayVersionNueva] = useState(false);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    if (process.env.NODE_ENV !== 'production') return;

    const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
    let primeraVez = true;

    const alCambiar = () => {
      // La primera activación es la instalación inicial: no molestamos.
      if (primeraVez) {
        primeraVez = false;
        return;
      }
      setHayVersionNueva(true);
    };

    const alRecibir = (evento: MessageEvent) => {
      if (evento.data?.tipo === 'version-nueva' && !primeraVez) setHayVersionNueva(true);
    };

    void navigator.serviceWorker
      .register(`${base}/sw.js`, { scope: `${base}/` })
      .then((registro) => {
        primeraVez = !navigator.serviceWorker.controller;
        // Mira si hay versión nueva cada vez que se vuelve a la app.
        const comprobar = () => void registro.update().catch(() => undefined);
        document.addEventListener('visibilitychange', comprobar);
        return registro;
      })
      .catch(() => undefined);

    navigator.serviceWorker.addEventListener('controllerchange', alCambiar);
    navigator.serviceWorker.addEventListener('message', alRecibir);

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', alCambiar);
      navigator.serviceWorker.removeEventListener('message', alRecibir);
    };
  }, []);

  if (!hayVersionNueva) return null;

  return (
    <div className="fixed inset-x-3 bottom-20 z-50 mx-auto max-w-sm">
      <div className="tarjeta flex items-center gap-3 p-3 shadow-[var(--sombra-elevada)]">
        <RefreshCw className="h-4 w-4 shrink-0 text-[var(--color-marca)]" aria-hidden />
        <p className="flex-1 text-[13px]">Hay una versión nueva de la app.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="shrink-0 rounded-lg bg-[var(--color-marca)] px-3 py-1.5 text-[13px] font-semibold text-white"
        >
          Recargar
        </button>
      </div>
    </div>
  );
}
