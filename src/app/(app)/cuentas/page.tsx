import { Banknote, CreditCard, PiggyBank, Plus, Wallet } from 'lucide-react';
import Link from 'next/link';
import type { TipoCuenta } from '@prisma/client';

import { Cabecera } from '@/components/cabecera';
import { BotonEnlace } from '@/components/ui/boton';
import { EstadoVacio } from '@/components/ui/estados';
import { ETIQUETA_TIPO_CUENTA, listarCuentas } from '@/lib/datos/cuentas';
import { CERO } from '@/lib/dinero';
import { euros } from '@/lib/formato';

export const metadata = { title: 'Cuentas · Finanzas' };
export const dynamic = 'force-dynamic';

const ICONO: Record<TipoCuenta, typeof Wallet> = {
  CORRIENTE: Wallet,
  AHORRO: PiggyBank,
  TARJETA: CreditCard,
  EFECTIVO: Banknote,
};

export default async function PaginaCuentas() {
  const cuentas = await listarCuentas();
  const total = cuentas
    .filter((c) => c.activa)
    .reduce((acc, c) => acc.plus(c.saldo), CERO);

  return (
    <>
      <Cabecera
        titulo="Cuentas"
        subtitulo={`${cuentas.length} cuenta${cuentas.length === 1 ? '' : 's'}`}
        accion={
          <BotonEnlace href="/cuentas/nueva" tamano="sm" aria-label="Nueva cuenta">
            <Plus className="h-4 w-4" aria-hidden />
            Nueva
          </BotonEnlace>
        }
      />

      <div className="flex flex-col gap-4 px-4 py-4">
        {cuentas.length === 0 ? (
          <EstadoVacio
            titulo="Todavía no hay cuentas"
            descripcion="Crea tu cuenta principal para empezar a registrar movimientos."
            icono={<Wallet className="h-5 w-5" aria-hidden />}
            accion={<BotonEnlace href="/cuentas/nueva">Crear cuenta</BotonEnlace>}
          />
        ) : (
          <>
            <div className="tarjeta bg-[var(--color-marca)] p-4 text-white">
              <p className="text-xs font-medium uppercase tracking-wide text-indigo-200">
                Balance total
              </p>
              <p className="cifras mt-1 text-[28px] font-bold leading-tight">{euros(total)}</p>
              <p className="mt-1 text-xs text-indigo-200">Solo cuentas activas</p>
            </div>

            <ul className="flex flex-col gap-2.5">
              {cuentas.map((cuenta) => {
                const Icono = ICONO[cuenta.tipo];
                const negativo = cuenta.saldo.isNegative();
                return (
                  <li key={cuenta.id}>
                    <Link
                      href={`/cuentas/${cuenta.id}`}
                      className="tarjeta flex items-center gap-3 p-3.5 transition-colors hover:bg-[var(--color-panel-suave)]"
                    >
                      <span
                        aria-hidden
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white"
                        style={{ backgroundColor: cuenta.color }}
                      >
                        <Icono className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate font-semibold">{cuenta.nombre}</span>
                          {!cuenta.activa ? (
                            <span className="shrink-0 rounded-full bg-[var(--color-panel-suave)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--color-texto-suave)]">
                              inactiva
                            </span>
                          ) : null}
                          {cuenta.esDefectoPago ? (
                            <span className="shrink-0 rounded-full bg-[var(--color-marca-suave)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--color-marca)]">
                              webhook
                            </span>
                          ) : null}
                        </span>
                        <span className="block truncate text-xs text-[var(--color-texto-suave)]">
                          {ETIQUETA_TIPO_CUENTA[cuenta.tipo]}
                          {cuenta.aliasTarjeta ? ` · ${cuenta.aliasTarjeta}` : ''}
                        </span>
                      </span>
                      <span
                        className={`cifras shrink-0 font-semibold ${negativo ? 'text-[var(--color-gasto)]' : ''}`}
                      >
                        {euros(cuenta.saldo)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </>
  );
}
