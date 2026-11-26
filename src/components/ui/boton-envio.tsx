'use client';

import { Loader2 } from 'lucide-react';
import { useFormStatus } from 'react-dom';

import { BOTON_BASE, BOTON_TAMANO, BOTON_VARIANTE, cx } from '@/components/ui/estilos';

type Props = {
  children: React.ReactNode;
  variante?: keyof typeof BOTON_VARIANTE;
  tamano?: keyof typeof BOTON_TAMANO;
  textoEnviando?: string;
  className?: string;
  name?: string;
  value?: string;
  formAction?: (datos: FormData) => void | Promise<void>;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
};

/** Boton de formulario que se desactiva y avisa mientras la accion corre. */
export function BotonEnvio({
  children,
  variante = 'principal',
  tamano = 'md',
  textoEnviando,
  className,
  ...resto
}: Props) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={cx(BOTON_BASE, BOTON_VARIANTE[variante], BOTON_TAMANO[tamano], className)}
      {...resto}
    >
      {pending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          {textoEnviando ?? 'Guardando…'}
        </>
      ) : (
        children
      )}
    </button>
  );
}
