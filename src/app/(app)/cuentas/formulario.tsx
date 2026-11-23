'use client';

import { Trash2 } from 'lucide-react';
import { useActionState } from 'react';

import { BotonEnvio } from '@/components/ui/boton-envio';
import {
  CampoColor,
  CampoImporte,
  CampoInterruptor,
  CampoSelect,
  CampoTexto,
} from '@/components/ui/campos';
import { MensajeError } from '@/components/ui/estados';
import type { ResultadoAccion } from '@/lib/validacion';

type Props = {
  accion: (previo: ResultadoAccion, datos: FormData) => Promise<ResultadoAccion>;
  accionBorrar?: (previo: ResultadoAccion, datos: FormData) => Promise<ResultadoAccion>;
  valores?: {
    nombre: string;
    tipo: string;
    saldoInicial: string;
    aliasTarjeta: string;
    color: string;
    activa: boolean;
    esDefectoPago: boolean;
  };
};

const TIPOS = [
  { valor: 'CORRIENTE', etiqueta: 'Cuenta corriente' },
  { valor: 'AHORRO', etiqueta: 'Ahorro' },
  { valor: 'TARJETA', etiqueta: 'Tarjeta' },
  { valor: 'EFECTIVO', etiqueta: 'Efectivo' },
];

export function FormularioCuenta({ accion, accionBorrar, valores }: Props) {
  const [estado, enviar] = useActionState<ResultadoAccion, FormData>(accion, { ok: true });

  return (
    <div className="flex flex-col gap-4">
      <form action={enviar} className="flex flex-col gap-4">
        <div className="tarjeta flex flex-col gap-4 p-4">
          <CampoTexto
            nombre="nombre"
            etiqueta="Nombre"
            requerido
            valorInicial={valores?.nombre}
            marcador="Cuenta nómina"
          />
          <CampoSelect
            nombre="tipo"
            etiqueta="Tipo"
            requerido
            opciones={TIPOS}
            valorInicial={valores?.tipo ?? 'CORRIENTE'}
          />
          <CampoImporte
            nombre="saldoInicial"
            etiqueta="Saldo inicial"
            valorInicial={valores?.saldoInicial ?? '0,00'}
            ayuda="Punto de partida. Los movimientos se suman sobre este saldo."
          />
          <CampoTexto
            nombre="aliasTarjeta"
            etiqueta="Alias de la tarjeta"
            valorInicial={valores?.aliasTarjeta}
            marcador="Visa ••1234"
            ayuda="Texto que manda Atajos en el campo «card», para asignar el pago a esta cuenta."
          />
          <CampoColor nombre="color" etiqueta="Color" valorInicial={valores?.color} />
        </div>

        <div className="flex flex-col gap-2.5">
          <CampoInterruptor
            nombre="activa"
            etiqueta="Cuenta activa"
            ayuda="Las inactivas no aparecen en los formularios."
            activoInicial={valores?.activa ?? true}
          />
          <CampoInterruptor
            nombre="esDefectoPago"
            etiqueta="Cuenta por defecto del webhook"
            ayuda="Recibe los pagos de Apple Pay cuando la tarjeta no encaja con ninguna cuenta."
            activoInicial={valores?.esDefectoPago ?? false}
          />
        </div>

        {estado.error ? <MensajeError>{estado.error}</MensajeError> : null}

        <BotonEnvio tamano="lg">Guardar cuenta</BotonEnvio>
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
        if (!window.confirm('¿Borrar esta cuenta? No se puede deshacer.')) {
          evento.preventDefault();
        }
      }}
      className="flex flex-col gap-2"
    >
      {estado.error ? <MensajeError>{estado.error}</MensajeError> : null}
      <BotonEnvio variante="fantasma" textoEnviando="Borrando…" className="text-[var(--color-gasto)]">
        <Trash2 className="h-4 w-4" aria-hidden />
        Borrar cuenta
      </BotonEnvio>
    </form>
  );
}
