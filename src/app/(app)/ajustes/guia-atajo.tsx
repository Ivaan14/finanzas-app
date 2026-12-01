'use client';

import { Check, Copy, Smartphone } from 'lucide-react';
import { useState } from 'react';

/** URL pública de la app, para construir el enlace del Atajo. */
function urlBase(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}`;
}

function BotonCopiar({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texto);
          setCopiado(true);
          setTimeout(() => setCopiado(false), 1800);
        } catch {
          setCopiado(false);
        }
      }}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--color-borde)] bg-[var(--color-panel)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--color-panel-suave)]"
    >
      {copiado ? (
        <>
          <Check className="h-3.5 w-3.5 text-[var(--color-ingreso)]" aria-hidden />
          Copiado
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" aria-hidden />
          Copiar
        </>
      )}
    </button>
  );
}

const PASOS = [
  'Abre la app Atajos y entra en la pestaña «Automatización».',
  'Toca «+» y elige «Crear automatización personal».',
  'Busca el disparador «Cartera» y selecciona «Al pagar con Cartera».',
  'Elige las tarjetas que quieras seguir y marca «Ejecutar inmediatamente».',
  'Añade la acción «Texto» y pega dentro el enlace de abajo.',
  'En el texto, sustituye COMERCIO e IMPORTE por las variables mágicas del disparador (Comercio e Importe) y PAGO por «Fecha actual».',
  'Añade después la acción «Abrir URL» y pásale ese texto.',
  'Guarda. En el primer pago iOS te pedirá permiso: acéptalo.',
];

export function GuiaAtajo() {
  const base = urlBase();
  const plantilla = `${base}/anadir/?comercio=COMERCIO&importe=IMPORTE&id=PAGO`;

  return (
    <div className="tarjeta p-4">
      <p className="mb-3 flex items-center gap-2 text-[15px] font-semibold">
        <Smartphone className="h-4 w-4 text-[var(--color-marca)]" aria-hidden />
        Apuntar los pagos del móvil solos
      </p>

      <p className="mb-3 text-[13px] leading-relaxed text-[var(--color-texto-suave)]">
        Una automatización de Atajos abre esta app con los datos del pago y el gasto queda
        apuntado. Verás Safari un segundo cada vez que pagues: sin servidor no hay forma de que
        pase en segundo plano.
      </p>

      <div className="mb-3">
        <p className="mb-1.5 text-[13px] font-medium text-[var(--color-texto-suave)]">
          Enlace para el Atajo
        </p>
        <div className="flex items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded-lg bg-[var(--color-panel-suave)] px-2.5 py-2 text-xs">
            {plantilla}
          </code>
          <BotonCopiar texto={plantilla} />
        </div>
      </div>

      <ol className="flex flex-col gap-2.5">
        {PASOS.map((paso, indice) => (
          <li key={paso} className="flex gap-2.5 text-[13px] leading-relaxed">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-marca-suave)] text-[11px] font-bold text-[var(--color-marca)]">
              {indice + 1}
            </span>
            <span>{paso}</span>
          </li>
        ))}
      </ol>

      <div className="mt-4 rounded-xl bg-[var(--color-aviso-fondo)] p-3 text-[13px] leading-relaxed text-[var(--color-aviso-texto)]">
        <p className="font-semibold">Úsala desde Safari, no desde el icono de inicio</p>
        <p className="mt-1">
          Si añades la app a la pantalla de inicio, iOS le da un almacén aparte del de Safari. El
          Atajo abre Safari, así que los pagos irían a un sitio y lo que escribas a mano en el
          icono, a otro. Elige uno de los dos: con el Atajo funcionando, usa siempre Safari y
          guárdala en favoritos.
        </p>
      </div>
    </div>
  );
}
