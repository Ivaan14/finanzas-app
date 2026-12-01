'use client';

/**
 * Entrada rapida de un pago desde el Atajo del iPhone.
 *
 * El Atajo abre esta direccion con los datos del pago en la URL:
 *   /anadir/?comercio=Mercadona&importe=3,40&id=<marca de tiempo>
 *
 * Como no hay servidor, es la propia pagina la que registra el gasto al
 * abrirse: aplica las reglas de categoria y el redondeo, y avisa de lo que
 * ha hecho. El parametro `id` evita que recargar la pagina lo duplique.
 */

import { AlertTriangle, Check, PiggyBank } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';

import { Cabecera } from '@/components/cabecera';
import { IconoCategoria } from '@/components/icono-categoria';
import { Boton, BotonEnlace } from '@/components/ui/boton';
import { Cargando, EstadoVacio } from '@/components/ui/estados';
import { useBaseDatos } from '@/lib/almacen/almacen';
import { registrarGastoRapido } from '@/lib/almacen/acciones';
import { categoriaPorId, cuentaDePagos } from '@/lib/almacen/consultas';
import { parsearImporte } from '@/lib/dinero';
import { euros } from '@/lib/formato';

const CLAVE_PROCESADOS = 'finanzas:pagos-procesados';

/** Recuerda los ultimos pagos registrados para no repetirlos al recargar. */
function yaProcesado(clave: string): boolean {
  try {
    const previos: string[] = JSON.parse(window.localStorage.getItem(CLAVE_PROCESADOS) ?? '[]');
    if (previos.includes(clave)) return true;
    window.localStorage.setItem(CLAVE_PROCESADOS, JSON.stringify([...previos, clave].slice(-80)));
    return false;
  } catch {
    return false;
  }
}

type Resultado =
  | {
      estado: 'registrado';
      movimientoId: string;
      importe: number;
      comercio: string;
      categoriaId: string | null;
      cuenta: string;
      redondeo: number;
    }
  | { estado: 'repetido' }
  | { estado: 'error'; mensaje: string };

function Contenido() {
  const base = useBaseDatos();
  const router = useRouter();
  const parametros = useSearchParams();
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const hecho = useRef(false);

  // Admite nombres en español y en inglés, por si el Atajo usa unos u otros.
  const comercio = (parametros.get('comercio') ?? parametros.get('merchant') ?? '').trim();
  const importeTexto = (parametros.get('importe') ?? parametros.get('amount') ?? '').trim();
  const referencia = (parametros.get('id') ?? parametros.get('ref') ?? '').trim();

  useEffect(() => {
    if (hecho.current) return;
    hecho.current = true;

    if (comercio.length === 0 || importeTexto.length === 0) {
      setResultado({ estado: 'error', mensaje: 'Al enlace le faltan el comercio o el importe.' });
      return;
    }

    const importe = parsearImporte(importeTexto);
    if (importe === null || importe <= 0) {
      setResultado({
        estado: 'error',
        mensaje: `No entiendo el importe «${importeTexto}».`,
      });
      return;
    }

    const cuenta = cuentaDePagos(base);
    if (!cuenta) {
      setResultado({
        estado: 'error',
        mensaje: 'No hay ninguna cuenta activa donde apuntar el pago. Crea una primero.',
      });
      return;
    }

    const clave = referencia || `${comercio}|${importe}|${new Date().toISOString().slice(0, 16)}`;
    if (yaProcesado(clave)) {
      setResultado({ estado: 'repetido' });
      return;
    }

    const salida = registrarGastoRapido({ comercio, importe, cuentaId: cuenta.id });
    setResultado({
      estado: 'registrado',
      movimientoId: salida.movimientoId,
      importe,
      comercio,
      categoriaId: salida.categoriaId,
      cuenta: cuenta.nombre,
      redondeo: salida.redondeo,
    });
  }, [base, comercio, importeTexto, referencia]);

  if (!resultado) return <Cargando texto="Apuntando el pago…" />;

  if (resultado.estado === 'error') {
    return (
      <>
        <Cabecera titulo="Pago no registrado" volverA="/" />
        <div className="px-4 py-4">
          <EstadoVacio
            titulo="No he podido apuntarlo"
            descripcion={resultado.mensaje}
            icono={<AlertTriangle className="h-5 w-5" aria-hidden />}
            accion={<BotonEnlace href="/movimientos/nuevo">Añadirlo a mano</BotonEnlace>}
          />
        </div>
      </>
    );
  }

  if (resultado.estado === 'repetido') {
    return (
      <>
        <Cabecera titulo="Pago ya apuntado" volverA="/" />
        <div className="px-4 py-4">
          <EstadoVacio
            titulo="Este pago ya estaba"
            descripcion="No lo he duplicado."
            accion={<BotonEnlace href="/movimientos">Ver movimientos</BotonEnlace>}
          />
        </div>
      </>
    );
  }

  const categoria = categoriaPorId(base, resultado.categoriaId);

  return (
    <>
      <Cabecera titulo="Pago apuntado" volverA="/" />

      <div className="flex flex-col gap-4 px-4 py-6">
        <div className="tarjeta flex flex-col items-center gap-3 px-6 py-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-exito-fondo)] text-[var(--color-ingreso)]">
            <Check className="h-6 w-6" aria-hidden />
          </span>

          <p className="cifras text-[32px] font-bold leading-none">{euros(resultado.importe)}</p>
          <p className="text-[15px] font-medium">{resultado.comercio}</p>

          <p className="flex items-center gap-1.5 text-sm text-[var(--color-texto-suave)]">
            {categoria ? (
              <>
                <span
                  aria-hidden
                  className="flex h-5 w-5 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: categoria.color }}
                >
                  <IconoCategoria nombre={categoria.icono} className="h-3 w-3" />
                </span>
                {categoria.nombre}
              </>
            ) : (
              'Sin categoría'
            )}
            <span aria-hidden>·</span>
            {resultado.cuenta}
          </p>

          {resultado.redondeo > 0 ? (
            <p className="mt-1 flex items-center gap-1.5 rounded-xl bg-[var(--color-marca-suave)] px-3 py-2 text-[13px] text-[var(--color-marca)]">
              <PiggyBank className="h-4 w-4 shrink-0" aria-hidden />
              {euros(resultado.redondeo)} a la hucha
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Boton
            variante="secundario"
            onClick={() => router.push(`/movimientos/editar?id=${resultado.movimientoId}`)}
          >
            Corregir
          </Boton>
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-[var(--color-marca)] px-4 text-sm font-semibold text-white"
          >
            Hecho
          </Link>
        </div>
      </div>
    </>
  );
}

export default function PaginaAnadir() {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido />
    </Suspense>
  );
}
