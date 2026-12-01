'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';

import { cx } from '@/components/ui/estilos';

type Tema = 'auto' | 'claro' | 'oscuro';

const CLAVE = 'finanzas:tema';

const OPCIONES: { valor: Tema; etiqueta: string; Icono: typeof Sun }[] = [
  { valor: 'claro', etiqueta: 'Claro', Icono: Sun },
  { valor: 'auto', etiqueta: 'Automático', Icono: Monitor },
  { valor: 'oscuro', etiqueta: 'Oscuro', Icono: Moon },
];

/** Aplica el tema al documento. En 'auto' manda el ajuste del sistema. */
function aplicar(tema: Tema) {
  const raiz = document.documentElement;
  if (tema === 'auto') raiz.removeAttribute('data-tema');
  else raiz.setAttribute('data-tema', tema);
}

export function SelectorTema() {
  const [tema, setTema] = useState<Tema>('auto');

  useEffect(() => {
    try {
      const guardado = window.localStorage.getItem(CLAVE) as Tema | null;
      if (guardado === 'claro' || guardado === 'oscuro' || guardado === 'auto') {
        setTema(guardado);
        aplicar(guardado);
      }
    } catch {
      // Sin almacenamiento, se queda en automático.
    }
  }, []);

  function elegir(nuevo: Tema) {
    setTema(nuevo);
    aplicar(nuevo);
    try {
      window.localStorage.setItem(CLAVE, nuevo);
    } catch {
      // El tema no se recordará, pero la sesión actual ya ha cambiado.
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label="Tema de la app"
      className="tarjeta flex gap-1 p-1"
    >
      {OPCIONES.map(({ valor, etiqueta, Icono }) => (
        <button
          key={valor}
          type="button"
          role="radio"
          aria-checked={tema === valor}
          onClick={() => elegir(valor)}
          className={cx(
            'flex flex-1 flex-col items-center gap-1 rounded-xl py-2.5 text-[12px] font-medium transition-colors',
            tema === valor
              ? 'bg-[var(--color-marca)] text-white'
              : 'text-[var(--color-texto-suave)] hover:bg-[var(--color-panel-suave)]',
          )}
        >
          <Icono className="h-4 w-4" aria-hidden />
          {etiqueta}
        </button>
      ))}
    </div>
  );
}
