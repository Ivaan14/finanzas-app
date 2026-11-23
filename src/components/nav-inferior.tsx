'use client';

import { ArrowLeftRight, LayoutGrid, PiggyBank, Settings, Wallet } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { cx } from '@/components/ui/estilos';

const PESTANAS = [
  { href: '/', etiqueta: 'Panel', Icono: LayoutGrid },
  { href: '/movimientos', etiqueta: 'Movimientos', Icono: ArrowLeftRight },
  { href: '/cuentas', etiqueta: 'Cuentas', Icono: Wallet },
  { href: '/huchas', etiqueta: 'Huchas', Icono: PiggyBank },
  { href: '/ajustes', etiqueta: 'Ajustes', Icono: Settings },
] as const;

export function NavInferior() {
  const ruta = usePathname();

  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--color-borde)] bg-white/95 backdrop-blur-sm"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <ul className="mx-auto flex max-w-lg">
        {PESTANAS.map(({ href, etiqueta, Icono }) => {
          const activa = href === '/' ? ruta === '/' : ruta.startsWith(href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={activa ? 'page' : undefined}
                className={cx(
                  'flex flex-col items-center gap-1 py-2.5 text-[10.5px] font-medium transition-colors',
                  activa ? 'text-[var(--color-marca)]' : 'text-[var(--color-texto-suave)]',
                )}
              >
                <Icono className="h-5 w-5" strokeWidth={activa ? 2.4 : 1.9} aria-hidden />
                {etiqueta}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
