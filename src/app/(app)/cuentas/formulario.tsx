'use client';

import { Trash2 } from 'lucide-react';
import { useState } from 'react';

import { Boton } from '@/components/ui/boton';
import { CampoColor, CampoImporte, CampoInterruptor, CampoSelect, CampoTexto } from '@/components/ui/campos';
import { MensajeError } from '@/components/ui/estados';
import type { DatosCuenta } from '@/lib/almacen/acciones';
import type { TipoCuenta } from '@/lib/almacen/tipos';
import { parsearImporte } from '@/lib/dinero';

export type ValoresCuenta = {
  nombre: string;
  tipo: TipoCuenta;
  saldoInicial: string;
  color: string;
  activa: boolean;
};

const TIPOS = [
  { valor: 'CORRIENTE', etiqueta: 'Cuenta corriente' },
  { valor: 'AHORRO', etiqueta: 'Ahorro' },
  { valor: 'TARJETA', etiqueta: 'Tarjeta' },
  { valor: 'EFECTIVO', etiqueta: 'Efectivo' },
];

export function FormularioCuenta({
  valores,
  alGuardar,
  alBorrar,
  avisoBorrado,
}: {
  valores: ValoresCuenta;
  alGuardar: (datos: DatosCuenta) => void;
  alBorrar?: () => void;
  avisoBorrado?: string;
}) {
  const [error, setError] = useState<string | null>(null);

  function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const datos = new FormData(evento.currentTarget);
    const nombre = String(datos.get('nombre') ?? '').trim();
    if (nombre.length === 0) {
      setError('Ponle un nombre a la cuenta');
      return;
    }

    const saldoInicial = parsearImporte(String(datos.get('saldoInicial') ?? '0'));
    if (saldoInicial === null) {
      setError('El saldo inicial no es un importe válido');
      return;
    }

    alGuardar({
      nombre,
      tipo: String(datos.get('tipo')) as TipoCuenta,
      saldoInicial,
      color: String(datos.get('color') ?? '#0284c7'),
      activa: datos.get('activa') === 'on',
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
            marcador="Cuenta nómina"
          />
          <CampoSelect
            nombre="tipo"
            etiqueta="Tipo"
            requerido
            opciones={TIPOS}
            valorInicial={valores.tipo}
          />
          <CampoImporte
            nombre="saldoInicial"
            etiqueta="Saldo inicial"
            valorInicial={valores.saldoInicial}
            ayuda="El dinero que hay hoy. Los movimientos se suman sobre este saldo."
          />
          <CampoColor nombre="color" etiqueta="Color" valorInicial={valores.color} />
        </div>

        <CampoInterruptor
          nombre="activa"
          etiqueta="Cuenta activa"
          ayuda="Las inactivas no aparecen en los formularios."
          activoInicial={valores.activa}
        />

        {error ? <MensajeError>{error}</MensajeError> : null}

        <Boton type="submit" tamano="lg">
          Guardar cuenta
        </Boton>
      </form>

      {alBorrar ? (
        <Boton
          variante="fantasma"
          className="text-[var(--color-gasto)]"
          onClick={() => {
            const mensaje = avisoBorrado ?? '¿Borrar esta cuenta? No se puede deshacer.';
            if (window.confirm(mensaje)) alBorrar();
          }}
        >
          <Trash2 className="h-4 w-4" aria-hidden />
          Borrar cuenta
        </Boton>
      ) : null}
    </div>
  );
}
