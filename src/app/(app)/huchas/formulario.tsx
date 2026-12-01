'use client';

import { Trash2 } from 'lucide-react';
import { useState } from 'react';

import { Boton } from '@/components/ui/boton';
import { CampoColor, CampoImporte, CampoInterruptor, CampoSelect, CampoTexto } from '@/components/ui/campos';
import { MensajeError, MensajeExito } from '@/components/ui/estados';
import type { DatosHucha } from '@/lib/almacen/acciones';
import { parsearImporte } from '@/lib/dinero';
import { desdeValorInputFecha } from '@/lib/fechas';

type Opcion = { valor: string; etiqueta: string };

export type ValoresHucha = {
  nombre: string;
  importeMeta: string;
  fechaObjetivo: string;
  cuentaId: string;
  color: string;
  esPrincipal: boolean;
  archivada: boolean;
};

export function FormularioHucha({
  valores,
  cuentas,
  alGuardar,
  alBorrar,
  mostrarArchivada,
}: {
  valores: ValoresHucha;
  cuentas: Opcion[];
  alGuardar: (datos: DatosHucha) => void;
  alBorrar?: () => void;
  mostrarArchivada?: boolean;
}) {
  const [error, setError] = useState<string | null>(null);

  function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const datos = new FormData(evento.currentTarget);
    const nombre = String(datos.get('nombre') ?? '').trim();
    if (nombre.length === 0) {
      setError('Ponle un nombre a la hucha');
      return;
    }

    const importeMeta = parsearImporte(String(datos.get('importeMeta') ?? ''));
    if (importeMeta === null || importeMeta <= 0) {
      setError('La meta tiene que ser mayor que 0');
      return;
    }

    const textoFecha = String(datos.get('fechaObjetivo') ?? '').trim();
    const fechaObjetivo = textoFecha ? desdeValorInputFecha(textoFecha) : null;
    if (textoFecha && !fechaObjetivo) {
      setError('La fecha objetivo no es válida');
      return;
    }

    alGuardar({
      nombre,
      importeMeta,
      fechaObjetivo: fechaObjetivo ? fechaObjetivo.toISOString() : null,
      cuentaId: String(datos.get('cuentaId') ?? '') || null,
      color: String(datos.get('color') ?? '#0d9488'),
      esPrincipal: datos.get('esPrincipal') === 'on',
      archivada: datos.get('archivada') === 'on',
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={enviar} className="flex flex-col gap-4">
        <div className="tarjeta flex flex-col gap-4 p-4">
          <CampoTexto
            nombre="nombre"
            etiqueta="Nombre"
            requerido
            valorInicial={valores.nombre}
            marcador="Colchón de emergencia"
          />
          <CampoImporte nombre="importeMeta" etiqueta="Meta" requerido valorInicial={valores.importeMeta} />
          <CampoTexto
            nombre="fechaObjetivo"
            etiqueta="Fecha objetivo"
            tipo="date"
            valorInicial={valores.fechaObjetivo}
            ayuda="Con fecha, la app calcula cuánto meter cada mes."
          />
          <CampoSelect
            nombre="cuentaId"
            etiqueta="Cuenta donde vive el dinero"
            opciones={cuentas}
            valorInicial={valores.cuentaId}
            vacio="Sin cuenta asignada"
            ayuda="Necesaria para aportar o retirar dinero."
          />
          <CampoColor nombre="color" etiqueta="Color" valorInicial={valores.color} />
        </div>

        <div className="flex flex-col gap-2.5">
          <CampoInterruptor
            nombre="esPrincipal"
            etiqueta="Hucha principal"
            ayuda="Recibe el redondeo automático de los gastos."
            activoInicial={valores.esPrincipal}
          />
          {mostrarArchivada ? (
            <CampoInterruptor
              nombre="archivada"
              etiqueta="Archivada"
              ayuda="Las archivadas no salen en el listado."
              activoInicial={valores.archivada}
            />
          ) : null}
        </div>

        {error ? <MensajeError>{error}</MensajeError> : null}

        <Boton type="submit" tamano="lg">
          Guardar hucha
        </Boton>
      </form>

      {alBorrar ? (
        <Boton
          variante="fantasma"
          className="text-[var(--color-gasto)]"
          onClick={() => {
            if (window.confirm('¿Borrar la hucha? Los movimientos se quedan, pero pierden la referencia.')) {
              alBorrar();
            }
          }}
        >
          <Trash2 className="h-4 w-4" aria-hidden />
          Borrar hucha
        </Boton>
      ) : null}
    </div>
  );
}

export function FormularioAportacion({
  cuentas,
  alMover,
}: {
  cuentas: Opcion[];
  alMover: (datos: { importe: number; cuentaOrigenId: string; retirar: boolean }) => string | null;
}) {
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);

  function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    setExito(null);

    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);

    const importe = parsearImporte(String(datos.get('importe') ?? ''));
    if (importe === null || importe <= 0) {
      setError('El importe tiene que ser mayor que 0');
      return;
    }

    const cuentaOrigenId = String(datos.get('cuentaOrigenId') ?? '');
    if (!cuentaOrigenId) {
      setError('Elige la cuenta');
      return;
    }

    const retirar = datos.get('retirar') === 'on';
    const fallo = alMover({ importe, cuentaOrigenId, retirar });
    if (fallo) {
      setError(fallo);
      return;
    }

    setExito(retirar ? 'Retirada registrada' : 'Aportación registrada');
    formulario.reset();
  }

  return (
    <form onSubmit={enviar} className="tarjeta flex flex-col gap-3.5 p-4">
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

      {error ? <MensajeError>{error}</MensajeError> : null}
      {exito ? <MensajeExito>{exito}</MensajeExito> : null}

      <Boton type="submit">Registrar movimiento</Boton>
    </form>
  );
}
