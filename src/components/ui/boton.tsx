import Link from 'next/link';

import { BOTON_BASE, BOTON_TAMANO, BOTON_VARIANTE, cx } from '@/components/ui/estilos';

type Variante = keyof typeof BOTON_VARIANTE;
type Tamano = keyof typeof BOTON_TAMANO;

type PropsComunes = {
  variante?: Variante;
  tamano?: Tamano;
  className?: string;
  children: React.ReactNode;
};

export function Boton({
  variante = 'principal',
  tamano = 'md',
  className,
  children,
  ...resto
}: PropsComunes & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cx(BOTON_BASE, BOTON_VARIANTE[variante], BOTON_TAMANO[tamano], className)}
      {...resto}
    >
      {children}
    </button>
  );
}

export function BotonEnlace({
  href,
  variante = 'principal',
  tamano = 'md',
  className,
  children,
  ...resto
}: PropsComunes & { href: string } & Omit<React.ComponentProps<typeof Link>, 'href' | 'className' | 'children'>) {
  return (
    <Link
      href={href}
      className={cx(BOTON_BASE, BOTON_VARIANTE[variante], BOTON_TAMANO[tamano], className)}
      {...resto}
    >
      {children}
    </Link>
  );
}
