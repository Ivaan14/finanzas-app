'use client';

import { Trash2 } from 'lucide-react';
import { useActionState, useState } from 'react';

import { BotonEnvio } from '@/components/ui/boton-envio';
import {
  CampoAreaTexto,
  CampoImporte,
  CampoSelect,
  CampoTexto,
} from '@/components/ui/campos';
import { MensajeError } from '@/components/ui/estados';
import { cx } from '@/components/ui/estilos';
import type { ResultadoAccion } from '@/lib/validacion';

type Opcion = { valor: string; etiqueta: string };
type Tipo = 'GASTO' | 'INGRESO' | 'TRANSFERENCIA';

type Props = {
  accion: (previo: ResultadoAccion, datos: FormData) => Promise<ResultadoAccion>;
  accionBorrar?: (previo: ResultadoAccion, datos: FormData) => Promise<ResultadoAccion>;
  cuentas: Opcion[];
  categorias: Opcion[];
  huchas: Opcion[];
  valores?: {
    tipo: Tipo;
    fecha: string;
    importe: string;
    concepto: string;
    cuentaId: string;
    cuentaDestinoId: string;
    categoriaId: string;
    huchaId: string;
    notas: string;
  };
};

const PESTANAS: { valor: Tipo; etiqueta: string; clase: string }[] = [
  { valor: 'GASTO', etiqueta: 'Gasto', clase: 'bg-[var(--color-gasto)]' },
  { valor: 'INGRESO', etiqueta: 'Ingreso', clase: 'bg-[var(--color-ingreso)]' },
  { valor: 'TRANSFERENCIA', etiqueta: 'Traspaso', clase: 'bg-[var(--color-ahorro)]' },
];

export function FormularioMovimiento({
  accion,
  accionBorrar,
  cuentas,
  categorias,
  huchas,
  valores,
}: Props) {
  const [estado, enviar] = useActionState<ResultadoAccion, FormData>(accion, { ok: true });
  const [tipo, setTipo] = useState<Tipo>(valores?.tipo ?? 'GASTO');
  const esTransferencia = tipo === 'TRANSFERENCIA';

  return (
    <div className="flex flex-col gap-4">
      <form action={enviar} className="flex flex-col gap-4">
        <input type="hidden" name="tipo" value={tipo} />

        <div
          role="tablist"
          aria-label="Tipo de movimiento"
          className="flex gap-1 rounded-xl border border-[var(--color-borde)] bg-[var(--color-panel)] p-1"
        >
          {PESTANAS.map((p) => (
            <button
              key={p.valor}
              type="button"
              role="tab"
              aria-selected={tipo === p.valor}
              onClick={() => setTipo(p.valor)}
              className={cx(
                'flex-1 rounded-lg py-2 text-[13px] font-semibold transition-colors',
                tipo === p.valor
                  ? `${p.clase} text-white`
                  : 'text-[var(--color-texto-suave)] hover:bg-[var(--color-panel-suave)]',
              )}
            >
              {p.etiqueta}
            </button>
          ))}
        </div>

        <div className="tarjeta flex flex-col gap-4 p-4">
          <CampoImporte
            nombre="importe"
            etiqueta="Importe"
            requerido
            valorInicial={valores?.importe}
          />
          <CampoTexto
            nombre="concepto"
            etiqueta="Concepto"
            requerido
            valorInicial={valores?.concepto}
            marcador={esTransferencia ? 'Traspaso a ahorro' : 'Mercadona'}
          />
          <CampoTexto
            nombre="fecha"
            etiqueta="Fecha"
            tipo="date"
            requerido
            valorInicial={valores?.fecha}
          />
          <CampoSelect
            nombre="cuentaId"
            etiqueta={esTransferencia ? 'Cuenta de origen' : 'Cuenta'}
            requerido
            opciones={cuentas}
            valorInicial={valores?.cuentaId}
            vacio={cuentas.length === 0 ? 'Crea una cuenta primero' : undefined}
          />

          {esTransferencia ? (
            <>
              <CampoSelect
                nombre="cuentaDestinoId"
                etiqueta="Cuenta de destino"
                requerido
                opciones={cuentas}
                valorInicial={valores?.cuentaDestinoId}
                vacio="Elige una cuenta"
              />
              {huchas.length > 0 ? (
                <CampoSelect
                  nombre="huchaId"
                  etiqueta="Hucha (opcional)"
                  opciones={huchas}
                  valorInicial={valores?.huchaId}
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
              valorInicial={valores?.categoriaId}
              vacio="Sin categoría"
            />
          )}

          <CampoAreaTexto nombre="notas" etiqueta="Notas" valorInicial={valores?.notas} />
        </div>

        {esTransferencia ? (
          <p className="px-1 text-xs text-[var(--color-texto-suave)]">
            Los traspasos entre tus cuentas no cuentan como ingreso ni como gasto.
          </p>
        ) : null}

        {estado.error ? <MensajeError>{estado.error}</MensajeError> : null}

        <BotonEnvio tamano="lg">Guardar movimiento</BotonEnvio>
      </form>

      {accionBorrar ? <BotonBorrar accion={accionBorrar} /> : null}
    </div>
  );
}

function BotonBorrar({
  accion,
}: {
  accion: (previo: ResultadoAccion, datos: FormData) => Promise<ResultadoAccion>;
}) {
  const [estado, enviar] = useActionState<ResultadoAccion, FormData>(accion, { ok: true });

  return (
    <form
      action={enviar}
      onSubmit={(evento) => {
        if (!window.confirm('¿Borrar este movimiento?')) evento.preventDefault();
      }}
      className="flex flex-col gap-2"
    >
      {estado.error ? <MensajeError>{estado.error}</MensajeError> : null}
      <BotonEnvio variante="fantasma" textoEnviando="Borrando…" className="text-[var(--color-gasto)]">
        <Trash2 className="h-4 w-4" aria-hidden />
        Borrar movimiento
      </BotonEnvio>
    </form>
  );
}
