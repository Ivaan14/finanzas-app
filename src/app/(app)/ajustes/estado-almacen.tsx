'use client';

import { CheckCircle2, HardDrive, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

import { pedirPersistencia, revisarAlmacen, type EstadoAlmacen } from '@/lib/almacen/diagnostico';
import { tamano } from '@/lib/formato-tamano';

function Fila({ etiqueta, valor, bien }: { etiqueta: string; valor: string; bien?: boolean }) {
  return (
    <li className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-[14px]">
      <span className="text-[var(--color-texto-suave)]">{etiqueta}</span>
      <span className="flex items-center gap-1.5 font-medium">
        {bien === true ? (
          <CheckCircle2 className="h-4 w-4 text-[var(--color-ingreso)]" aria-hidden />
        ) : bien === false ? (
          <XCircle className="h-4 w-4 text-[var(--color-gasto)]" aria-hidden />
        ) : null}
        {valor}
      </span>
    </li>
  );
}

export function EstadoAlmacenamiento() {
  const [estado, setEstado] = useState<EstadoAlmacen | null>(null);

  useEffect(() => {
    // Entrar en Ajustes es buen momento para pedir la proteccion: el
    // navegador la concede con mas facilidad a quien usa la app.
    void pedirPersistencia().then(() => revisarAlmacen().then(setEstado));
  }, []);

  if (!estado) return null;

  return (
    <div className="flex flex-col gap-2">
      <ul className="tarjeta divide-y divide-[var(--color-borde)] overflow-hidden">
        <Fila
          etiqueta="Guarda los datos"
          valor={estado.escribe ? 'Sí' : 'No'}
          bien={estado.escribe}
        />
        <Fila
          etiqueta="Espacio disponible"
          valor={estado.cuotaBytes === null ? 'No lo dice' : tamano(estado.cuotaBytes)}
          bien={estado.cuotaBytes === null ? undefined : estado.cuotaBytes >= 50 * 1_048_576}
        />
        <Fila
          etiqueta="Ocupado por la app"
          valor={estado.usoBytes === null ? 'No lo dice' : tamano(estado.usoBytes)}
        />
        <Fila
          etiqueta="Protegido contra borrado"
          valor={
            estado.persistente === null
              ? 'El navegador no lo dice'
              : estado.persistente
                ? 'Sí'
                : 'No garantizado'
          }
          bien={estado.persistente ?? undefined}
        />
        <Fila etiqueta="Veces que has abierto la app" valor={String(estado.visitas)} />
        <Fila
          etiqueta="Última copia de seguridad"
          valor={
            estado.diasSinCopia === null
              ? 'Ninguna todavía'
              : estado.diasSinCopia === 0
                ? 'Hoy'
                : `Hace ${estado.diasSinCopia} día${estado.diasSinCopia === 1 ? '' : 's'}`
          }
          bien={estado.diasSinCopia === null ? false : estado.diasSinCopia <= 30}
        />
      </ul>

      <p className="flex gap-2 px-1 text-xs text-[var(--color-texto-suave)]">
        <HardDrive className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
        <span>
          Si «Guarda los datos» dice No, o el espacio es muy pequeño, estás en navegación privada:
          al cerrar la pestaña se borra todo. Ábrela en una pestaña normal de Safari. Si
          «Protegido contra borrado» no es Sí, Safari puede limpiar los datos por su cuenta:
          instalar la app en la pantalla de inicio ayuda a que lo conceda.
        </span>
      </p>
    </div>
  );
}
