'use client';

import { Eye, EyeOff, LogOut, Play, Trash2 } from 'lucide-react';
import { useActionState, useState } from 'react';

import { BotonCopiar } from '@/app/(app)/importar/cliente';
import { Boton } from '@/components/ui/boton';
import { BotonEnvio } from '@/components/ui/boton-envio';
import { CampoImporte, CampoInterruptor, CampoSelect, CampoTexto } from '@/components/ui/campos';
import { MensajeError, MensajeExito } from '@/components/ui/estados';
import { CAMPO, cx } from '@/components/ui/estilos';
import type { ResultadoAccion } from '@/lib/validacion';

import { salir } from './acciones';

type Accion = (previo: ResultadoAccion, datos: FormData) => Promise<ResultadoAccion>;
type Opcion = { valor: string; etiqueta: string };

export function FormularioAjustes({
  accion,
  cuentas,
  huchas,
  valores,
}: {
  accion: Accion;
  cuentas: Opcion[];
  huchas: Opcion[];
  valores: {
    redondeoActivo: boolean;
    cuentaDefectoPagoId: string;
    huchaPrincipalId: string;
    umbralHormiga: string;
    minRepeticionesHormiga: number;
    margenAlertaRitmo: number;
  };
}) {
  const [estado, enviar] = useActionState<ResultadoAccion, FormData>(accion, { ok: true });

  return (
    <form action={enviar} className="flex flex-col gap-3">
      <CampoInterruptor
        nombre="redondeoActivo"
        etiqueta="Redondeo automático"
        ayuda="Cada pago redondea al euro superior y la diferencia va a la hucha principal."
        activoInicial={valores.redondeoActivo}
      />

      <div className="tarjeta flex flex-col gap-4 p-4">
        <CampoSelect
          nombre="cuentaDefectoPagoId"
          etiqueta="Cuenta por defecto del webhook"
          opciones={cuentas}
          valorInicial={valores.cuentaDefectoPagoId}
          vacio="La primera activa"
          ayuda="Recibe los pagos cuya tarjeta no encaja con ninguna cuenta."
        />
        <CampoSelect
          nombre="huchaPrincipalId"
          etiqueta="Hucha principal"
          opciones={huchas}
          valorInicial={valores.huchaPrincipalId}
          vacio="Sin hucha principal"
          ayuda="Destino del redondeo."
        />
        <div className="grid grid-cols-2 gap-3">
          <CampoImporte
            nombre="umbralHormiga"
            etiqueta="Gasto hormiga hasta"
            valorInicial={valores.umbralHormiga}
          />
          <CampoTexto
            nombre="minRepeticionesHormiga"
            etiqueta="Repeticiones mínimas"
            tipo="number"
            valorInicial={valores.minRepeticionesHormiga}
          />
        </div>
        <CampoTexto
          nombre="margenAlertaRitmo"
          etiqueta="Margen de alerta (puntos)"
          tipo="number"
          valorInicial={valores.margenAlertaRitmo}
          ayuda="Salta la alerta si el consumo supera el % de mes transcurrido más este margen."
        />
      </div>

      {estado.error ? <MensajeError>{estado.error}</MensajeError> : null}
      {estado.ok && estado.mensaje ? <MensajeExito>{estado.mensaje}</MensajeExito> : null}

      <BotonEnvio>Guardar ajustes</BotonEnvio>
    </form>
  );
}

export function PanelWebhook({
  url,
  token,
  accionSimular,
}: {
  url: string;
  token: string;
  accionSimular: Accion;
}) {
  const [visible, setVisible] = useState(false);
  const [estado, enviar] = useActionState<ResultadoAccion, FormData>(accionSimular, { ok: true });

  return (
    <div className="flex flex-col gap-3">
      <div className="tarjeta flex flex-col gap-3 p-4">
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-[var(--color-texto-suave)]">
            URL del webhook
          </p>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-lg bg-[var(--color-panel-suave)] px-2.5 py-2 text-xs">
              {url}
            </code>
            <BotonCopiar texto={url} />
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[13px] font-medium text-[var(--color-texto-suave)]">
            Token (cabecera Authorization)
          </p>
          <div className="flex items-center gap-2">
            <code
              className={cx(
                'min-w-0 flex-1 truncate rounded-lg bg-[var(--color-panel-suave)] px-2.5 py-2 text-xs',
                !visible && 'tracking-widest',
              )}
            >
              {visible ? `Bearer ${token}` : '•'.repeat(Math.min(28, token.length + 7))}
            </code>
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              aria-label={visible ? 'Ocultar token' : 'Mostrar token'}
              className="shrink-0 rounded-lg border border-[var(--color-borde)] bg-[var(--color-panel)] p-2 hover:bg-[var(--color-panel-suave)]"
            >
              {visible ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
            </button>
            <BotonCopiar texto={`Bearer ${token}`} />
          </div>
        </div>
      </div>

      <form action={enviar} className="tarjeta flex flex-col gap-3 p-4">
        <p className="text-[15px] font-semibold">Simular pago de Apple Pay</p>
        <div className="grid grid-cols-2 gap-3">
          <input name="comercio" defaultValue="Mercadona" className={CAMPO} aria-label="Comercio" />
          <input
            name="cantidad"
            defaultValue="3,40 €"
            className={cx(CAMPO, 'cifras text-right')}
            aria-label="Importe"
          />
        </div>
        {estado.error ? <MensajeError>{estado.error}</MensajeError> : null}
        {estado.ok && estado.mensaje ? <MensajeExito>{estado.mensaje}</MensajeExito> : null}
        <BotonEnvio variante="secundario" textoEnviando="Enviando…">
          <Play className="h-4 w-4" aria-hidden />
          Enviar pago de prueba
        </BotonEnvio>
      </form>
    </div>
  );
}

export function ZonaPeligro({ accion }: { accion: Accion }) {
  const [abierto, setAbierto] = useState(false);
  const [estado, enviar] = useActionState<ResultadoAccion, FormData>(accion, { ok: true });

  return (
    <div className="flex flex-col gap-3">
      {!abierto ? (
        <Boton variante="secundario" onClick={() => setAbierto(true)} className="text-[var(--color-gasto)]">
          <Trash2 className="h-4 w-4" aria-hidden />
          Borrar datos de prueba
        </Boton>
      ) : (
        <form action={enviar} className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
          <p className="text-sm font-semibold text-rose-900">
            Esto borra todo lo marcado como dato de prueba
          </p>
          <p className="mt-1 text-xs text-rose-800">
            Cuentas, movimientos, huchas y recurrentes del seed. Lo que hayas creado tú se queda.
            Escribe <strong>BORRAR</strong> para confirmar.
          </p>
          <input
            name="confirmacion"
            placeholder="BORRAR"
            aria-label="Escribe BORRAR para confirmar"
            className={cx(CAMPO, 'mt-3')}
          />
          {estado.error ? (
            <p className="mt-2 text-sm text-rose-800" role="alert">
              {estado.error}
            </p>
          ) : null}
          {estado.ok && estado.mensaje ? (
            <p className="mt-2 text-sm text-emerald-800" role="status">
              {estado.mensaje}
            </p>
          ) : null}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Boton type="button" variante="secundario" onClick={() => setAbierto(false)}>
              Cancelar
            </Boton>
            <BotonEnvio variante="peligro" textoEnviando="Borrando…">
              Borrar ahora
            </BotonEnvio>
          </div>
        </form>
      )}

      <form action={salir}>
        <BotonEnvio variante="fantasma" className="w-full" textoEnviando="Saliendo…">
          <LogOut className="h-4 w-4" aria-hidden />
          Cerrar sesión
        </BotonEnvio>
      </form>
    </div>
  );
}
