import { Share } from 'lucide-react';

const PASOS = [
  'Abre la app en Safari (en el iPhone tiene que ser Safari, no Chrome).',
  'Toca el botón Compartir, el cuadrado con la flecha hacia arriba.',
  'Baja y elige «Añadir a pantalla de inicio».',
  'Confirma con «Añadir». Te queda como una app más, sin barra del navegador.',
];

export function GuiaInstalar() {
  return (
    <div className="tarjeta p-4">
      <p className="mb-3 flex items-center gap-2 text-[15px] font-semibold">
        <Share className="h-4 w-4 text-[var(--color-marca)]" aria-hidden />
        Instalarla en el iPhone
      </p>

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

      <p className="mt-3 text-xs text-[var(--color-texto-suave)]">
        Ojo: una app instalada guarda sus datos aparte de Safari. Si usas el Atajo del iPhone,
        que abre Safari, quédate solo con Safari.
      </p>
    </div>
  );
}
