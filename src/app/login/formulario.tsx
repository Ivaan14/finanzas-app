'use client';

import { Lock } from 'lucide-react';
import { useActionState } from 'react';

import { BotonEnvio } from '@/components/ui/boton-envio';
import { MensajeError } from '@/components/ui/estados';
import { CAMPO, ETIQUETA } from '@/components/ui/estilos';

import { entrar, type EstadoLogin } from './acciones';

export function FormularioLogin({ volver }: { volver?: string }) {
  const [estado, accion] = useActionState<EstadoLogin, FormData>(entrar, {});

  return (
    <form action={accion} className="flex flex-col gap-4" noValidate>
      {volver ? <input type="hidden" name="volver" value={volver} /> : null}

      <div>
        <label htmlFor="contrasena" className={ETIQUETA}>
          Contraseña
        </label>
        <input
          id="contrasena"
          name="contrasena"
          type="password"
          autoComplete="current-password"
          inputMode="text"
          required
          autoFocus
          className={CAMPO}
          placeholder="••••••••"
        />
      </div>

      {estado.error ? <MensajeError>{estado.error}</MensajeError> : null}

      <BotonEnvio tamano="lg" textoEnviando="Comprobando…">
        <Lock className="h-4 w-4" aria-hidden />
        Entrar
      </BotonEnvio>
    </form>
  );
}
