'use client';

import { AlertTriangle, Check, Copy, FileSpreadsheet, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { Boton } from '@/components/ui/boton';
import { MensajeError, MensajeExito } from '@/components/ui/estados';
import { CAMPO, ETIQUETA, cx } from '@/components/ui/estilos';
import type { Previsualizacion } from '@/lib/datos/importacion';
import { adivinarColumnas, detectarSeparador, parsearCsv } from '@/lib/csv';
import { euros, fecha as formatearFecha } from '@/lib/formato';

import { importarCsv, previsualizarCsv } from './acciones';

type Paso = 'fichero' | 'columnas' | 'previa' | 'hecho';

export function ImportadorCsv({ cuentas }: { cuentas: { valor: string; etiqueta: string }[] }) {
  const router = useRouter();
  const [paso, setPaso] = useState<Paso>('fichero');
  const [error, setError] = useState<string | null>(null);
  const [nombreFichero, setNombreFichero] = useState('');
  const [separador, setSeparador] = useState<string>(';');
  const [filas, setFilas] = useState<string[][]>([]);
  const [tieneCabecera, setTieneCabecera] = useState(true);
  const [columnas, setColumnas] = useState({ fecha: 0, concepto: 1, importe: 2 });
  const [invertirSigno, setInvertirSigno] = useState(false);
  const [cuentaId, setCuentaId] = useState(cuentas[0]?.valor ?? '');
  const [previa, setPrevia] = useState<Previsualizacion | null>(null);
  const [omitirDuplicados, setOmitirDuplicados] = useState(true);
  const [guardados, setGuardados] = useState(0);
  const [pendiente, iniciar] = useTransition();

  async function alElegirFichero(evento: React.ChangeEvent<HTMLInputElement>) {
    const fichero = evento.target.files?.[0];
    if (!fichero) return;

    setError(null);
    const texto = await fichero.text();
    const sep = detectarSeparador(texto);
    const parseadas = parsearCsv(texto, sep);

    if (parseadas.length === 0) {
      setError('El fichero está vacío o no se ha podido leer.');
      return;
    }

    setNombreFichero(fichero.name);
    setSeparador(sep);
    setFilas(parseadas);
    setColumnas(adivinarColumnas(parseadas[0] ?? []));
    setPaso('columnas');
  }

  const cabecera = tieneCabecera ? (filas[0] ?? []) : [];
  const cuerpo = tieneCabecera ? filas.slice(1) : filas;
  const opcionesColumna = (filas[0] ?? []).map((valor, indice) => ({
    valor: indice,
    etiqueta: tieneCabecera ? valor || `Columna ${indice + 1}` : `Columna ${indice + 1}`,
  }));

  function pedirPrevia() {
    setError(null);
    iniciar(async () => {
      const respuesta = await previsualizarCsv({ filas: cuerpo, columnas, invertirSigno });
      if (!respuesta.ok) {
        setError(respuesta.error);
        return;
      }
      setPrevia(respuesta.previa);
      setPaso('previa');
    });
  }

  function confirmar() {
    if (!previa) return;
    setError(null);

    const aGuardar = previa.filas
      .filter((f) => !f.error && (!omitirDuplicados || !f.duplicado))
      .map((f) => ({
        fechaIso: f.fechaIso!,
        concepto: f.concepto,
        importe: f.importe,
        tipo: f.tipo,
        categoriaId: f.categoriaId,
      }));

    iniciar(async () => {
      const respuesta = await importarCsv({ cuentaId, filas: aGuardar });
      if (!respuesta.ok) {
        setError(respuesta.error);
        return;
      }
      setGuardados(respuesta.guardados);
      setPaso('hecho');
      router.refresh();
    });
  }

  if (paso === 'hecho') {
    return (
      <div className="flex flex-col gap-4">
        <div className="tarjeta flex flex-col items-center gap-2 px-6 py-10 text-center">
          <span className="mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-[var(--color-ingreso)]">
            <Check className="h-5 w-5" aria-hidden />
          </span>
          <p className="font-semibold">
            {guardados} movimiento{guardados === 1 ? '' : 's'} importado
            {guardados === 1 ? '' : 's'}
          </p>
          <p className="text-sm text-[var(--color-texto-suave)]">Ya están en tus movimientos.</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Boton variante="secundario" onClick={() => router.push('/movimientos')}>
            Ver movimientos
          </Boton>
          <Boton
            variante="suave"
            onClick={() => {
              setPaso('fichero');
              setFilas([]);
              setPrevia(null);
              setGuardados(0);
            }}
          >
            Importar otro
          </Boton>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Pasos actual={paso} />

      {paso === 'fichero' ? (
        <div className="tarjeta flex flex-col items-center gap-3 px-6 py-10 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-marca-suave)] text-[var(--color-marca)]">
            <FileSpreadsheet className="h-5 w-5" aria-hidden />
          </span>
          <p className="font-semibold">Elige el CSV del banco</p>
          <p className="max-w-xs text-sm text-[var(--color-texto-suave)]">
            Separador «;» o «,». Se detecta solo. Nada sale de tu navegador hasta que confirmes.
          </p>
          <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-marca)] px-4 py-2.5 text-sm font-semibold text-white">
            <Upload className="h-4 w-4" aria-hidden />
            Seleccionar fichero
            <input type="file" accept=".csv,.txt,text/csv" onChange={alElegirFichero} className="sr-only" />
          </label>
        </div>
      ) : null}

      {paso === 'columnas' ? (
        <div className="tarjeta flex flex-col gap-4 p-4">
          <p className="text-sm">
            <span className="font-semibold">{nombreFichero}</span>
            <span className="text-[var(--color-texto-suave)]">
              {' '}
              · {filas.length} líneas · separador «{separador === '\t' ? 'tab' : separador}»
            </span>
          </p>

          <label className="flex items-center gap-2.5 text-[15px]">
            <input
              type="checkbox"
              checked={tieneCabecera}
              onChange={(e) => setTieneCabecera(e.target.checked)}
              className="h-5 w-5 accent-[var(--color-marca)]"
            />
            La primera fila son los títulos de las columnas
          </label>

          {(['fecha', 'concepto', 'importe'] as const).map((campo) => (
            <div key={campo}>
              <label htmlFor={`col-${campo}`} className={ETIQUETA}>
                Columna de {campo}
              </label>
              <select
                id={`col-${campo}`}
                value={columnas[campo]}
                onChange={(e) => setColumnas({ ...columnas, [campo]: Number(e.target.value) })}
                className={CAMPO}
              >
                {opcionesColumna.map((o) => (
                  <option key={o.valor} value={o.valor}>
                    {o.etiqueta}
                  </option>
                ))}
              </select>
            </div>
          ))}

          <label className="flex items-start gap-2.5 text-[15px]">
            <input
              type="checkbox"
              checked={invertirSigno}
              onChange={(e) => setInvertirSigno(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-marca)]"
            />
            <span>
              Invertir el signo
              <span className="block text-xs text-[var(--color-texto-suave)]">
                Márcalo si tu banco pone los gastos en positivo.
              </span>
            </span>
          </label>

          <div>
            <label htmlFor="cuentaImportar" className={ETIQUETA}>
              Cuenta de destino
            </label>
            <select
              id="cuentaImportar"
              value={cuentaId}
              onChange={(e) => setCuentaId(e.target.value)}
              className={CAMPO}
            >
              {cuentas.map((c) => (
                <option key={c.valor} value={c.valor}>
                  {c.etiqueta}
                </option>
              ))}
            </select>
          </div>

          {cabecera.length > 0 ? (
            <p className="rounded-xl bg-[var(--color-panel-suave)] px-3 py-2 text-xs text-[var(--color-texto-suave)]">
              Ejemplo: {cuerpo[0]?.[columnas.fecha] ?? '—'} · {cuerpo[0]?.[columnas.concepto] ?? '—'}{' '}
              · {cuerpo[0]?.[columnas.importe] ?? '—'}
            </p>
          ) : null}

          {error ? <MensajeError>{error}</MensajeError> : null}

          <Boton onClick={pedirPrevia} disabled={pendiente || cuentas.length === 0}>
            {pendiente ? 'Analizando…' : 'Ver vista previa'}
          </Boton>
        </div>
      ) : null}

      {paso === 'previa' && previa ? (
        <div className="flex flex-col gap-3">
          <div className="tarjeta grid grid-cols-3 divide-x divide-[var(--color-borde)] p-0">
            <Resumen etiqueta="Listas" valor={previa.validas} />
            <Resumen etiqueta="Duplicadas" valor={previa.duplicadas} acento="aviso" />
            <Resumen etiqueta="Con error" valor={previa.conError} acento="error" />
          </div>

          {previa.duplicadas > 0 ? (
            <label className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-900">
              <input
                type="checkbox"
                checked={omitirDuplicados}
                onChange={(e) => setOmitirDuplicados(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-aviso)]"
              />
              <span>
                Omitir {previa.duplicadas} duplicado{previa.duplicadas === 1 ? '' : 's'}
                <span className="block text-xs">Misma fecha, mismo importe y mismo concepto.</span>
              </span>
            </label>
          ) : null}

          <ul className="tarjeta max-h-96 divide-y divide-[var(--color-borde)] overflow-y-auto">
            {previa.filas.slice(0, 120).map((fila) => (
              <li
                key={fila.indice}
                className={cx(
                  'flex items-center gap-3 px-3.5 py-2.5 text-sm',
                  fila.error && 'bg-rose-50',
                  fila.duplicado && !fila.error && 'bg-amber-50',
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{fila.concepto || '—'}</span>
                  <span className="block truncate text-xs text-[var(--color-texto-suave)]">
                    {fila.fechaIso ? formatearFecha(fila.fechaIso) : fila.fecha}
                    {fila.categoria ? ` · ${fila.categoria}` : ''}
                    {fila.duplicado ? ' · ya existe' : ''}
                  </span>
                </span>
                {fila.error ? (
                  <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--color-gasto)]">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                    {fila.error}
                  </span>
                ) : (
                  <span
                    className={cx(
                      'cifras shrink-0 font-semibold',
                      fila.tipo === 'INGRESO' && 'text-[var(--color-ingreso)]',
                    )}
                  >
                    {fila.tipo === 'INGRESO' ? '+' : '−'}
                    {euros(fila.importe)}
                  </span>
                )}
              </li>
            ))}
          </ul>

          {previa.filas.length > 120 ? (
            <p className="px-1 text-xs text-[var(--color-texto-suave)]">
              Se muestran las primeras 120 de {previa.filas.length}.
            </p>
          ) : null}

          {error ? <MensajeError>{error}</MensajeError> : null}
          {previa.validas === 0 && previa.duplicadas === 0 ? (
            <MensajeError>No hay ninguna fila que se pueda importar.</MensajeError>
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <Boton variante="secundario" onClick={() => setPaso('columnas')} disabled={pendiente}>
              Atrás
            </Boton>
            <Boton onClick={confirmar} disabled={pendiente || previa.validas === 0}>
              {pendiente ? 'Guardando…' : `Importar ${previa.validas}`}
            </Boton>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Resumen({
  etiqueta,
  valor,
  acento,
}: {
  etiqueta: string;
  valor: number;
  acento?: 'aviso' | 'error';
}) {
  return (
    <div className="px-3 py-3 text-center">
      <p
        className={cx(
          'cifras text-xl font-bold',
          acento === 'aviso' && 'text-[var(--color-aviso)]',
          acento === 'error' && 'text-[var(--color-gasto)]',
        )}
      >
        {valor}
      </p>
      <p className="text-[11px] uppercase tracking-wide text-[var(--color-texto-suave)]">
        {etiqueta}
      </p>
    </div>
  );
}

function Pasos({ actual }: { actual: Paso }) {
  const pasos: { clave: Paso; etiqueta: string }[] = [
    { clave: 'fichero', etiqueta: 'Fichero' },
    { clave: 'columnas', etiqueta: 'Columnas' },
    { clave: 'previa', etiqueta: 'Revisar' },
  ];
  const indiceActual = pasos.findIndex((p) => p.clave === actual);

  return (
    <ol className="flex items-center gap-1.5 px-1">
      {pasos.map((paso, indice) => (
        <li key={paso.clave} className="flex flex-1 items-center gap-1.5">
          <span
            className={cx(
              'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
              indice <= indiceActual
                ? 'bg-[var(--color-marca)] text-white'
                : 'bg-[var(--color-panel-suave)] text-[var(--color-texto-suave)]',
            )}
          >
            {indice < indiceActual ? <Check className="h-3.5 w-3.5" aria-hidden /> : indice + 1}
          </span>
          <span
            className={cx(
              'text-xs font-medium',
              indice === indiceActual ? 'text-[var(--color-texto)]' : 'text-[var(--color-texto-suave)]',
            )}
          >
            {paso.etiqueta}
          </span>
          {indice < pasos.length - 1 ? (
            <span className="h-px flex-1 bg-[var(--color-borde)]" aria-hidden />
          ) : null}
        </li>
      ))}
    </ol>
  );
}

/** Botón de copiar reutilizable (lo usa también Ajustes). */
export function BotonCopiar({ texto, etiqueta }: { texto: string; etiqueta?: string }) {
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
          {etiqueta ?? 'Copiar'}
        </>
      )}
    </button>
  );
}

export { MensajeExito };
