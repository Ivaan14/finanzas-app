import {
  CalendarClock,
  ChevronRight,
  FileSpreadsheet,
  PiggyBank,
  Tags,
  Target,
} from 'lucide-react';
import Link from 'next/link';
import { headers } from 'next/headers';

import { Cabecera } from '@/components/cabecera';
import { TituloSeccion } from '@/components/ui/tarjeta';
import { listarCuentas } from '@/lib/datos/cuentas';
import { urlApp } from '@/lib/entorno';
import { prisma } from '@/lib/prisma';

import { borrarDatosDemo, guardarAjustes, simularPagoApplePay } from './acciones';
import { FormularioAjustes, PanelWebhook, ZonaPeligro } from './cliente';
import { GuiaAtajo } from './guia-atajo';
import { GuiaInstalar } from './guia-instalar';

export const metadata = { title: 'Ajustes · Finanzas' };
export const dynamic = 'force-dynamic';

const ENLACES = [
  {
    href: '/ajustes/presupuestos',
    titulo: 'Presupuestos y objetivo',
    detalle: 'Límite por categoría y cuánto quieres ahorrar',
    Icono: Target,
  },
  {
    href: '/ajustes/recurrentes',
    titulo: 'Gastos recurrentes',
    detalle: 'Alquiler, nómina, suscripciones',
    Icono: CalendarClock,
  },
  {
    href: '/ajustes/reglas',
    titulo: 'Reglas de categoría',
    detalle: 'Palabra clave a categoría',
    Icono: Tags,
  },
  {
    href: '/importar',
    titulo: 'Importar CSV',
    detalle: 'Cargar el extracto del banco',
    Icono: FileSpreadsheet,
  },
  { href: '/huchas', titulo: 'Huchas', detalle: 'Metas de ahorro', Icono: PiggyBank },
] as const;

export default async function PaginaAjustes() {
  const [ajustes, cuentas, huchas, demo] = await Promise.all([
    prisma.ajustes.findUnique({ where: { id: 1 } }),
    listarCuentas(),
    prisma.hucha.findMany({ where: { archivada: false }, orderBy: { creadaEn: 'asc' } }),
    prisma.movimiento.count({ where: { esDemo: true } }),
  ]);

  const cabeceras = await headers();
  const anfitrion = cabeceras.get('host');
  const protocolo = cabeceras.get('x-forwarded-proto') ?? 'https';
  const base = urlApp() ?? (anfitrion ? `${protocolo}://${anfitrion}` : '');
  const urlWebhook = `${base}/api/webhooks/apple-pay`;
  const token = process.env.WEBHOOK_SECRET ?? '';

  return (
    <>
      <Cabecera titulo="Ajustes" />

      <div className="flex flex-col gap-5 px-4 py-4">
        <section>
          <TituloSeccion>Secciones</TituloSeccion>
          <ul className="tarjeta divide-y divide-[var(--color-borde)] overflow-hidden">
            {ENLACES.map(({ href, titulo, detalle, Icono }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="flex items-center gap-3 px-3.5 py-3 transition-colors hover:bg-[var(--color-panel-suave)]"
                >
                  <span
                    aria-hidden
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-marca-suave)] text-[var(--color-marca)]"
                  >
                    <Icono className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-medium">{titulo}</span>
                    <span className="block truncate text-xs text-[var(--color-texto-suave)]">
                      {detalle}
                    </span>
                  </span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-[var(--color-texto-suave)]"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <TituloSeccion>Webhook de Apple Pay</TituloSeccion>
          <PanelWebhook url={urlWebhook} token={token} accionSimular={simularPagoApplePay} />
        </section>

        <section>
          <GuiaAtajo />
        </section>

        <section>
          <GuiaInstalar />
        </section>

        <section>
          <TituloSeccion>Comportamiento</TituloSeccion>
          <FormularioAjustes
            accion={guardarAjustes}
            cuentas={cuentas.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
            huchas={huchas.map((h) => ({ valor: h.id, etiqueta: h.nombre }))}
            valores={{
              redondeoActivo: ajustes?.redondeoActivo ?? false,
              cuentaDefectoPagoId: ajustes?.cuentaDefectoPagoId ?? '',
              huchaPrincipalId: ajustes?.huchaPrincipalId ?? '',
              umbralHormiga: (ajustes?.umbralHormiga ?? '10').toString().replace('.', ','),
              minRepeticionesHormiga: ajustes?.minRepeticionesHormiga ?? 4,
              margenAlertaRitmo: ajustes?.margenAlertaRitmo ?? 20,
            }}
          />
        </section>

        <section>
          <TituloSeccion>Datos</TituloSeccion>
          {demo > 0 ? (
            <p className="mb-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[13px] text-amber-900">
              Tienes {demo} movimientos marcados como datos de prueba.
            </p>
          ) : (
            <p className="mb-2 px-1 text-[13px] text-[var(--color-texto-suave)]">
              No hay datos de prueba cargados.
            </p>
          )}
          <ZonaPeligro accion={borrarDatosDemo} />
        </section>
      </div>
    </>
  );
}
