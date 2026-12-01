'use client';

import { AlertTriangle, Check, FileSpreadsheet, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Cabecera } from '@/components/cabecera';
import { Boton, BotonEnlace } from '@/components/ui/boton';
import { EstadoVacio, MensajeError } from '@/components/ui/estados';
import { CAMPO, ETIQUETA, cx } from '@/components/ui/estilos';
import { useBaseDatos } from '@/lib/almacen/almacen';
import { hashMovimiento, importarMovimientos } from '@/lib/almacen/acciones';
import { categorizarPorReglas, listarCuentas } from '@/lib/almacen/consultas';
import { adivinarColumnas, detectarSeparador, parsearCsv } from '@/lib/csv';
import { parsearImporte } from '@/lib/dinero';
import { desdeValorInputFecha } from '@/lib/fechas';
import { euros, fecha as formatearFecha } from '@/lib/formato';
import type { BaseDatos } from '@/lib/almacen/tipos';

type Paso = 'fichero' | 'columnas' | 'previa' | 'hecho';

type FilaPrevia = {
  indice: number;
  fechaTexto: string;
  fecha: Date | null;
  concepto: string;
  importe: number | null;
  tipo: 'GASTO' | 'INGRESO';
  categoriaId: string | null;
  categoria: string | null;
  duplicado: boolean;
  error: string | null;
};

function analizar(
  base: BaseDatos,
  filas: string[][],
  columnas: { fecha: number; concepto: number; importe: number },
  invertirSigno: boolean,
): FilaPrevia[] {
  const existentes = new Set(
    base.movimientos.map((movimiento) => movimiento.hashDedupe).filter(Boolean) as string[],
  );

  return filas.map((fila, indice) => {
    const fechaTexto = fila[columnas.fecha]?.trim() ?? '';
    const concepto = fila[columnas.concepto]?.trim() ?? '';
    const textoImporte = fila[columnas.importe]?.trim() ?? '';

    const fecha = desdeValorInputFecha(fechaTexto);
    const importe = parsearImporte(textoImporte);

    const base_ = {
      indice,
      fechaTexto,
      concepto,
      fecha,
      importe,
      tipo: 'GASTO' as const,
      categoriaId: null,
      categoria: null,
      duplicado: false,
    };

    if (!fecha) return { ...base_, error: 'Fecha no válida' };
    if (importe === null || importe <= 0) return { ...base_, error: 'Importe no válido' };
    if (concepto.length === 0) return { ...base_, error: 'Falta el concepto' };

    // El signo original decide si es ingreso o gasto.
    const negativo = /^\s*-/.test(textoImporte) || /\(.*\)/.test(textoImporte);
    const esIngreso = invertirSigno ? negativo : !negativo;
    const coincidencia = esIngreso ? null : categorizarPorReglas(base, concepto);

    return {
      ...base_,
      fecha,
      importe,
      tipo: esIngreso ? ('INGRESO' as const) : ('GASTO' as const),
      categoriaId: coincidencia?.categoriaId ?? null,
      categoria: coincidencia?.nombre ?? null,
      duplicado: existentes.has(hashMovimiento(fecha, importe, concepto)),
      error: null,
    };
  });
}

export default function PaginaImportar() {
  const base = useBaseDatos();
  const router = useRouter();
  const cuentas = listarCuentas(base, { soloActivas: true });

  const [paso, setPaso] = useState<Paso>('fichero');
  const [error, setError] = useState<string | null>(null);
  const [nombreFichero, setNombreFichero] = useState('');
  const [separador, setSeparador] = useState(';');
  const [filas, setFilas] = useState<string[][]>([]);
  const [tieneCabecera, setTieneCabecera] = useState(true);
  const [columnas, setColumnas] = useState({ fecha: 0, concepto: 1, importe: 2 });
  const [invertirSigno, setInvertirSigno] = useState(false);
  const [cuentaId, setCuentaId] = useState('');
  const [previa, setPrevia] = useState<FilaPrevia[]>([]);
  const [omitirDuplicados, setOmitirDuplicados] = useState(true);
  const [guardados, setGuardados] = useState(0);

  if (cuentas.length === 0) {
    return (
      <>
        <Cabecera titulo="Importar CSV" volverA="/ajustes" />
        <div className="px-4 py-4">
          <EstadoVacio
            titulo="Necesitas una cuenta"
            descripcion="Crea la cuenta donde quieres cargar el extracto."
            accion={<BotonEnlace href="/cuentas/nueva">Crear cuenta</BotonEnlace>}
          />
        </div>
      </>
    );
  }

  const cuentaElegida = cuentaId || cuentas[0]!.id;
  const cuerpo = tieneCabecera ? filas.slice(1) : filas;
  const opcionesColumna = (filas[0] ?? []).map((valor, indice) => ({
    valor: indice,
    etiqueta: tieneCabecera ? valor || `Columna ${indice + 1}` : `Columna ${indice + 1}`,
  }));

  const validas = previa.filter((fila) => !fila.error && !fila.duplicado).length;
  const duplicadas = previa.filter((fila) => fila.duplicado).length;
  const conError = previa.filter((fila) => fila.error).length;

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

  if (paso === 'hecho') {
    return (
      <>
        <Cabecera titulo="Importar CSV" volverA="/ajustes" />
        <div className="flex flex-col gap-4 px-4 py-4">
          <div className="tarjeta flex flex-col items-center gap-2 px-6 py-10 text-center">
            <span className="mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-exito-fondo)] text-[var(--color-ingreso)]">
              <Check className="h-5 w-5" aria-hidden />
            </span>
            <p className="font-semibold">
              {guardados} movimiento{guardados === 1 ? '' : 's'} importado
              {guardados === 1 ? '' : 's'}
            </p>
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
                setPrevia([]);
              }}
            >
              Importar otro
            </Boton>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Cabecera titulo="Importar CSV" subtitulo="Extracto del banco" volverA="/ajustes" />

      <div className="flex flex-col gap-4 px-4 py-4">
        {paso === 'fichero' ? (
          <div className="tarjeta flex flex-col items-center gap-3 px-6 py-10 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-marca-suave)] text-[var(--color-marca)]">
              <FileSpreadsheet className="h-5 w-5" aria-hidden />
            </span>
            <p className="font-semibold">Elige el CSV del banco</p>
            <p className="max-w-xs text-sm text-[var(--color-texto-suave)]">
              Separador «;» o «,». Se detecta solo. El fichero no sale de tu móvil.
            </p>
            <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-marca)] px-4 py-2.5 text-sm font-semibold text-white">
              <Upload className="h-4 w-4" aria-hidden />
              Seleccionar fichero
              <input
                type="file"
                accept=".csv,.txt,text/csv"
                onChange={alElegirFichero}
                className="sr-only"
              />
            </label>
            {error ? <MensajeError>{error}</MensajeError> : null}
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
                  {opcionesColumna.map((opcion) => (
                    <option key={opcion.valor} value={opcion.valor}>
                      {opcion.etiqueta}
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
                value={cuentaElegida}
                onChange={(e) => setCuentaId(e.target.value)}
                className={CAMPO}
              >
                {cuentas.map((cuenta) => (
                  <option key={cuenta.id} value={cuenta.id}>
                    {cuenta.nombre}
                  </option>
                ))}
              </select>
            </div>

            <p className="rounded-xl bg-[var(--color-panel-suave)] px-3 py-2 text-xs text-[var(--color-texto-suave)]">
              Ejemplo: {cuerpo[0]?.[columnas.fecha] ?? '—'} · {cuerpo[0]?.[columnas.concepto] ?? '—'}{' '}
              · {cuerpo[0]?.[columnas.importe] ?? '—'}
            </p>

            <Boton
              onClick={() => {
                setPrevia(analizar(base, cuerpo, columnas, invertirSigno));
                setPaso('previa');
              }}
            >
              Ver vista previa
            </Boton>
          </div>
        ) : null}

        {paso === 'previa' ? (
          <>
            <div className="tarjeta grid grid-cols-3 divide-x divide-[var(--color-borde)] p-0">
              <Resumen etiqueta="Listas" valor={validas} />
              <Resumen etiqueta="Duplicadas" valor={duplicadas} acento="aviso" />
              <Resumen etiqueta="Con error" valor={conError} acento="error" />
            </div>

            {duplicadas > 0 ? (
              <label className="flex items-start gap-2.5 rounded-xl border border-[var(--color-aviso-borde)] bg-[var(--color-aviso-fondo)] px-3.5 py-3 text-sm text-[var(--color-aviso-texto)]">
                <input
                  type="checkbox"
                  checked={omitirDuplicados}
                  onChange={(e) => setOmitirDuplicados(e.target.checked)}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-aviso)]"
                />
                <span>
                  Omitir {duplicadas} duplicado{duplicadas === 1 ? '' : 's'}
                  <span className="block text-xs">Misma fecha, mismo importe y mismo concepto.</span>
                </span>
              </label>
            ) : null}

            <ul className="tarjeta max-h-96 divide-y divide-[var(--color-borde)] overflow-y-auto">
              {previa.slice(0, 120).map((fila) => (
                <li
                  key={fila.indice}
                  className={cx(
                    'flex items-center gap-3 px-3.5 py-2.5 text-sm',
                    fila.error && 'bg-[var(--color-error-fondo)]',
                    fila.duplicado && !fila.error && 'bg-[var(--color-aviso-fondo)]',
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{fila.concepto || '—'}</span>
                    <span className="block truncate text-xs text-[var(--color-texto-suave)]">
                      {fila.fecha ? formatearFecha(fila.fecha) : fila.fechaTexto}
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
                      {euros(fila.importe ?? 0)}
                    </span>
                  )}
                </li>
              ))}
            </ul>

            {previa.length > 120 ? (
              <p className="px-1 text-xs text-[var(--color-texto-suave)]">
                Se muestran las primeras 120 de {previa.length}.
              </p>
            ) : null}

            <div className="grid grid-cols-2 gap-2">
              <Boton variante="secundario" onClick={() => setPaso('columnas')}>
                Atrás
              </Boton>
              <Boton
                disabled={validas === 0}
                onClick={() => {
                  const aGuardar = previa
                    .filter((fila) => !fila.error && (!omitirDuplicados || !fila.duplicado))
                    .map((fila) => ({
                      fecha: fila.fecha!,
                      importe: fila.importe!,
                      tipo: fila.tipo,
                      concepto: fila.concepto,
                      categoriaId: fila.categoriaId,
                    }));

                  setGuardados(importarMovimientos(aGuardar, cuentaElegida));
                  setPaso('hecho');
                }}
              >
                Importar {validas}
              </Boton>
            </div>
          </>
        ) : null}
      </div>
    </>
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
