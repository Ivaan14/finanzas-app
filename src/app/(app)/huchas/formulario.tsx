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
  cuentas: { valor: string; etiqueta: string }[];
  valores?: {
    nombre: string;
    importeMeta: string;
    fechaObjetivo: string;
    cuentaId: string;
    color: string;
    esPrincipal: boolean;
    archivada: boolean;
  };
};

export function FormularioHucha({ accion, accionBorrar, cuentas, valores }: Props) {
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
            marcador="Colchón de emergencia"
          />
          <CampoImporte
            nombre="importeMeta"
            etiqueta="Meta"
            requerido
            valorInicial={valores?.importeMeta}
          />
          <CampoTexto
            nombre="fechaObjetivo"
            etiqueta="Fecha objetivo"
            tipo="date"
            valorInicial={valores?.fechaObjetivo}
            ayuda="Con fecha, la app calcula cuánto meter cada mes."
          />
          <CampoSelect
            nombre="cuentaId"
            etiqueta="Cuenta donde vive el dinero"
            opciones={cuentas}
            valorInicial={valores?.cuentaId}
            vacio="Sin cuenta asignada"
            ayuda="Necesaria para aportar o retirar dinero."
          />
          <CampoColor nombre="color" etiqueta="Color" valorInicial={valores?.color ?? '#0f9f6e'} />
        </div>

        <div className="flex flex-col gap-2.5">
          <CampoInterruptor
            nombre="esPrincipal"
            etiqueta="Hucha principal"
            ayuda="Recibe el redondeo automático de los pagos."
            activoInicial={valores?.esPrincipal ?? false}
          />
          {valores ? (
            <CampoInterruptor
              nombre="archivada"
              etiqueta="Archivada"
              ayuda="Las archivadas no salen en el listado."
              activoInicial={valores.archivada}
            />
          ) : null}
        </div>

        {estado.error ? <MensajeError>{estado.error}</MensajeError> : null}

        <BotonEnvio tamano="lg">Guardar hucha</BotonEnvio>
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
        if (
          !window.confirm('¿Borrar la hucha? Los movimientos se quedan, pero pierden la referencia.')
        ) {
          evento.preventDefault();
        }
      }}
    >
      {estado.error ? <MensajeError>{estado.error}</MensajeError> : null}
      <BotonEnvio variante="fantasma" textoEnviando="Borrando…" className="w-full text-[var(--color-gasto)]">
        <Trash2 className="h-4 w-4" aria-hidden />
        Borrar hucha
      </BotonEnvio>
    </form>
  );
}

export function FormularioAportacion({
  accion,
  cuentas,
}: {
  accion: (previo: ResultadoAccion, datos: FormData) => Promise<ResultadoAccion>;
  cuentas: { valor: string; etiqueta: string }[];
}) {
  const [estado, enviar] = useActionState<ResultadoAccion, FormData>(accion, { ok: true });

  return (
    <form action={enviar} className="tarjeta flex flex-col gap-3.5 p-4">
      <CampoImporte nombre="importe" etiqueta="Importe" requerido />
      <CampoSelect
        nombre="cuentaOrigenId"
        etiqueta="Desde / hacia la cuenta"
        requerido
        opciones={cuentas}
        vacio="Elige una cuenta"
      />
      <CampoInterruptor
        nombre="retirar"
        etiqueta="Es una retirada"
        ayuda="Marcado, saca dinero de la hucha en vez de meterlo."
      />

      {estado.error ? <MensajeError>{estado.error}</MensajeError> : null}
      {estado.ok && estado.mensaje ? (
        <p role="status" className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
          {estado.mensaje}
        </p>
      ) : null}

      <BotonEnvio>Registrar movimiento</BotonEnvio>
    </form>
  );
}
