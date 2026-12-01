'use client';

import { Trash2 } from 'lucide-react';
import { useState } from 'react';

import { Boton } from '@/components/ui/boton';
import { CampoAreaTexto, CampoImporte, CampoSelect, CampoTexto } from '@/components/ui/campos';
import { MensajeError } from '@/components/ui/estados';
import { cx } from '@/components/ui/estilos';
import type { DatosMovimiento } from '@/lib/almacen/acciones';
import type { TipoMovimiento } from '@/lib/almacen/tipos';
import { parsearImporte } from '@/lib/dinero';
import { desdeValorInputFecha } from '@/lib/fechas';

type Opcion = { valor: string; etiqueta: string };

export type ValoresMovimiento = {
  tipo: TipoMovimiento;
  fecha: string;
  importe: string;
  concepto: string;
  cuentaId: string;
  cuentaDestinoId: string;
  categoriaId: string;
  huchaId: string;
  notas: string;
};

const PESTANAS: { valor: TipoMovimiento; etiqueta: string; clase: string }[] = [
  { valor: 'GASTO', etiqueta: 'Gasto', clase: 'bg-[var(--color-gasto)]' },
  { valor: 'INGRESO', etiqueta: 'Ingreso', clase: 'bg-[var(--color-ingreso)]' },
  { valor: 'TRANSFERENCIA', etiqueta: 'Traspaso', clase: 'bg-[var(--color-ahorro)]' },
];

export function FormularioMovimiento({
  valores,
  cuentas,
  categorias,
  huchas,
  alGuardar,
  alBorrar,
}: {
  valores: ValoresMovimiento;
  cuentas: Opcion[];
  categorias: Opcion[];
  huchas: Opcion[];
  alGuardar: (datos: DatosMovimiento) => void;
  alBorrar?: () => void;
}) {
  const [tipo, setTipo] = useState<TipoMovimiento>(valores.tipo);
  const [error, setError] = useState<string | null>(null);
  const esTransferencia = tipo === 'TRANSFERENCIA';

  function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const datos = new FormData(evento.currentTarget);
    const texto = (campo: string) => String(datos.get(campo) ?? '').trim();

    const importe = parsearImporte(texto('importe'));
    if (importe === null || importe <= 0) {
      setError('El importe tiene que ser mayor que 0');
      return;
    }

    const fecha = desdeValorInputFecha(texto('fecha'));
    if (!fecha) {
      setError('La fecha no es válida');
      return;
    }

    const concepto = texto('concepto');
    if (concepto.length === 0) {
      setError('Escribe un concepto');
      return;
    }

    const cuentaId = texto('cuentaId');
    if (!cuentaId) {
      setError('Elige una cuenta');
      return;
    }

    const cuentaDestinoId = texto('cuentaDestinoId') || null;
    if (esTransferencia) {
      if (!cuentaDestinoId) {
        setError('Elige la cuenta de destino');
        return;
      }
      if (cuentaDestinoId === cuentaId) {
        setError('El origen y el destino tienen que ser cuentas distintas');
        return;
      }
    }

    alGuardar({
      fecha,
      importe,
      tipo,
      concepto,
      notas: texto('notas') || null,
      cuentaId,
      cuentaDestinoId,
      categoriaId: texto('categoriaId') || null,
      huchaId: texto('huchaId') || null,
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={enviar} className="flex flex-col gap-4">
        <div
          role="tablist"
          aria-label="Tipo de movimiento"
          className="flex gap-1 rounded-xl border border-[var(--color-borde)] bg-[var(--color-panel)] p-1"
        >
          {PESTANAS.map((pestana) => (
            <button
              key={pestana.valor}
              type="button"
              role="tab"
              aria-selected={tipo === pestana.valor}
              onClick={() => setTipo(pestana.valor)}
              className={cx(
                'flex-1 rounded-lg py-2 text-[13px] font-semibold transition-colors',
                tipo === pestana.valor
                  ? `${pestana.clase} text-white`
                  : 'text-[var(--color-texto-suave)] hover:bg-[var(--color-panel-suave)]',
              )}
            >
              {pestana.etiqueta}
            </button>
          ))}
        </div>

        <div className="tarjeta flex flex-col gap-4 p-4">
          <CampoImporte nombre="importe" etiqueta="Importe" requerido valorInicial={valores.importe} />
          <CampoTexto
            nombre="concepto"
            etiqueta="Concepto"
            requerido
            valorInicial={valores.concepto}
            marcador={esTransferencia ? 'Traspaso a ahorro' : 'Mercadona'}
          />
          <CampoTexto nombre="fecha" etiqueta="Fecha" tipo="date" requerido valorInicial={valores.fecha} />
          <CampoSelect
            nombre="cuentaId"
            etiqueta={esTransferencia ? 'Cuenta de origen' : 'Cuenta'}
            requerido
            opciones={cuentas}
            valorInicial={valores.cuentaId}
          />

          {esTransferencia ? (
            <>
              <CampoSelect
                nombre="cuentaDestinoId"
                etiqueta="Cuenta de destino"
                requerido
                opciones={cuentas}
                valorInicial={valores.cuentaDestinoId}
                vacio="Elige una cuenta"
              />
              {huchas.length > 0 ? (
                <CampoSelect
                  nombre="huchaId"
                  etiqueta="Hucha (opcional)"
                  opciones={huchas}
                  valorInicial={valores.huchaId}
                  vacio="Sin hucha"
                  ayuda="Si lo asignas a una hucha, cuenta como aportación."
                />
              ) : null}
            </>
          ) : (
            <CampoSelect
              nombre="categoriaId"
              etiqueta="Categoría"
              opciones={categorias}
              valorInicial={valores.categoriaId}
              vacio="Sin categoría"
            />
          )}

          <CampoAreaTexto nombre="notas" etiqueta="Notas" valorInicial={valores.notas} />
        </div>

        {esTransferencia ? (
          <p className="px-1 text-xs text-[var(--color-texto-suave)]">
            Los traspasos entre tus cuentas no cuentan como ingreso ni como gasto.
          </p>
        ) : null}

        {error ? <MensajeError>{error}</MensajeError> : null}

        <Boton type="submit" tamano="lg">
          Guardar movimiento
        </Boton>
      </form>

      {alBorrar ? (
        <Boton
          variante="fantasma"
          className="text-[var(--color-gasto)]"
          onClick={() => {
            if (window.confirm('¿Borrar este movimiento?')) alBorrar();
          }}
        >
          <Trash2 className="h-4 w-4" aria-hidden />
          Borrar movimiento
        </Boton>
      ) : null}
    </div>
  );
}
