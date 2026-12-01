import { cx } from '@/components/ui/estilos';
import type { DiaDelMes } from '@/lib/motor/tendencia';
import { euros } from '@/lib/formato';

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

/**
 * Calendario del mes con cada dia tenido segun lo gastado. Escala de un
 * solo tono, de claro a oscuro: es una magnitud, no categorias.
 */
export function MapaCalor({ dias }: { dias: DiaDelMes[] }) {
  const maximo = Math.max(...dias.map((dia) => dia.total), 1);
  const primero = dias[0]?.diaSemana ?? 0;

  const tono = (total: number) => {
    if (total === 0) return 0;
    // Raiz cuadrada: los dias flojos no desaparecen frente a un dia enorme.
    return Math.max(0.16, Math.sqrt(total / maximo));
  };

  return (
    <div>
      <div className="mb-1.5 grid grid-cols-7 gap-1">
        {DIAS.map((dia, indice) => (
          <span
            key={`${dia}-${indice}`}
            className="text-center text-[10px] font-semibold text-[var(--color-texto-suave)]"
          >
            {dia}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: primero }, (_, indice) => (
          <span key={`hueco-${indice}`} aria-hidden />
        ))}

        {dias.map((dia) => {
          const intensidad = tono(dia.total);
          return (
            <span
              key={dia.dia}
              title={`${dia.dia}: ${euros(dia.total)}`}
              className={cx(
                'flex aspect-square items-center justify-center rounded-md text-[10px] font-medium',
                dia.futuro && 'opacity-35',
                intensidad > 0.55 ? 'text-white' : 'text-[var(--color-texto-suave)]',
              )}
              style={{
                backgroundColor:
                  intensidad === 0
                    ? 'var(--color-panel-suave)'
                    : `color-mix(in oklab, var(--color-marca) ${Math.round(intensidad * 100)}%, white)`,
              }}
            >
              {dia.dia}
            </span>
          );
        })}
      </div>

      <div className="mt-2.5 flex items-center justify-end gap-1.5 text-[10px] text-[var(--color-texto-suave)]">
        <span>Menos</span>
        {[0, 0.3, 0.55, 0.8, 1].map((nivel) => (
          <span
            key={nivel}
            aria-hidden
            className="h-3 w-3 rounded-sm"
            style={{
              backgroundColor:
                nivel === 0
                  ? 'var(--color-panel-suave)'
                  : `color-mix(in oklab, var(--color-marca) ${Math.round(nivel * 100)}%, white)`,
            }}
          />
        ))}
        <span>Más</span>
      </div>
    </div>
  );
}
