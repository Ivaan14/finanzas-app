'use client';

import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bug,
  CalendarDays,
  Flame,
  PiggyBank,
  Receipt,
  Repeat,
  Store,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';

import { AccesosRapidos } from '@/components/accesos-rapidos';
import { BarraProgreso } from '@/components/barra-progreso';
import { MapaCalor } from '@/components/mapa-calor';
import { GraficoCategorias } from '@/components/graficos/categorias';
import { GraficoEvolucion } from '@/components/graficos/evolucion';
import { IconoCategoria } from '@/components/icono-categoria';
import { Kpi } from '@/components/kpi';
import { TituloSeccion } from '@/components/ui/tarjeta';
import {
  balanceTotal,
  gastoSinPresupuesto,
  gastosPorCategoria,
  tasaAhorroPresentable,
  totalesMes,
} from '@/lib/almacen/consultas';
import type { BaseDatos } from '@/lib/almacen/tipos';
import { anioMes, rangoMes, ultimosMeses } from '@/lib/fechas';
import { capitalizar, euros, fecha as formatearFecha, mesCorto, mesLargo, porcentaje, porcentajeDesdePuntos } from '@/lib/formato';
import { revisarPresupuestos } from '@/lib/motor/alertas';
import { calcularGastoDiarioSeguro } from '@/lib/motor/gasto-diario';
import { detectarGastosHormiga, detectarSuscripciones } from '@/lib/motor/patrones';
import { calcularRacha, gastoPorDia, proyectarMes, topComercios } from '@/lib/motor/tendencia';

export function Panel({ base }: { base: BaseDatos }) {
  const { anio, mes } = anioMes();
  const { desde, hasta } = rangoMes(anio, mes);

  const totales = totalesMes(base, anio, mes);
  const tasa = tasaAhorroPresentable(base);
  const sinPresupuesto = gastoSinPresupuesto(base);
  const gastoDiario = calcularGastoDiarioSeguro(base);
  const presupuestos = revisarPresupuestos(base);
  const categorias = gastosPorCategoria(base, desde, hasta);
  const hormiga = detectarGastosHormiga(base);
  const recurrentesDetectados = detectarSuscripciones(base);
  const suscripciones = recurrentesDetectados.filter((fila) => !fila.esRecibo);
  const recibos = recurrentesDetectados.filter((fila) => fila.esRecibo);
  const proyeccion = proyectarMes(base);
  const racha = calcularRacha(base, gastoDiario.importeDiario);
  const dias = gastoPorDia(base);
  const comercios = topComercios(base);
  const totalCategorias = categorias.reduce((acc, c) => acc + c.total, 0);

  const evolucion = ultimosMeses(6).map((m) => {
    const t = totalesMes(base, m.anio, m.mes);
    return {
      etiqueta: mesCorto(m.anio, m.mes),
      ingresos: t.ingresos,
      gastos: t.gastos,
      ahorro: t.neto,
    };
  });

  const datos = {
    balance: balanceTotal(base),
    ingresos: totales.ingresos,
    gastos: totales.gastos,
    tasaAhorro: tasa.valor,
    evolucion,
    // Las graficas trabajan en euros; los textos, en centimos.
    categorias: categorias.map((c) => ({ ...c, total: c.total })),
    totalCategorias,
    hormiga,
    suscripciones,
    recibos,
  };

  return (
    <div className="flex flex-col gap-5 px-4 py-4">
      {/* Gasto diario seguro: el numero que de verdad usa el dia a dia */}
      <section>
        <div
          className={
            gastoDiario.enNumerosRojos
              ? 'tarjeta border-[var(--color-aviso-borde)] bg-[var(--color-aviso-fondo)] p-4'
              : 'tarjeta-heroe p-4'
          }
        >
          <p
            className={`flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide ${gastoDiario.enNumerosRojos ? 'text-[var(--color-aviso-texto)]' : 'text-white/70'}`}
          >
            <CalendarDays className="h-3.5 w-3.5" aria-hidden />
            Gasto diario seguro
          </p>
          <p
            className={`cifras mt-1 text-[32px] font-bold leading-none ${gastoDiario.enNumerosRojos ? 'text-[var(--color-aviso-texto)]' : ''}`}
          >
            {euros(gastoDiario.importeDiario)}
          </p>
          <p
            className={`mt-1.5 text-xs ${gastoDiario.enNumerosRojos ? 'text-[var(--color-aviso-texto)]' : 'text-white/70'}`}
          >
            {gastoDiario.enNumerosRojos
              ? `Cuidado: te faltan ${euros(Math.abs(gastoDiario.disponible))} para cubrir lo que queda del mes.`
              : `${gastoDiario.diasRestantes} día${gastoDiario.diasRestantes === 1 ? '' : 's'} hasta fin de mes · ${euros(gastoDiario.disponible)} disponibles`}
          </p>

          {racha.dias > 0 ? (
            <p
              className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold ${gastoDiario.enNumerosRojos ? 'bg-[var(--color-aviso-fondo)] text-[var(--color-aviso-texto)]' : 'bg-white/15'}`}
            >
              <Flame className="h-3.5 w-3.5" aria-hidden />
              {racha.dias} día{racha.dias === 1 ? '' : 's'} seguidos sin pasarte
            </p>
          ) : null}

          {gastoDiario.recurrentesPendientes > 0 ||
          gastoDiario.ahorroPendiente > 0 ? (
            <p
              className={`mt-2 border-t pt-2 text-[11px] ${gastoDiario.enNumerosRojos ? 'border-[var(--color-aviso-borde)] text-[var(--color-aviso-texto)]' : 'border-white/20 text-white/70'}`}
            >
              Ya reservado: {euros(gastoDiario.recurrentesPendientes)} de recibos pendientes
              {gastoDiario.ahorroPendiente > 0
                ? ` y ${euros(gastoDiario.ahorroPendiente)} de ahorro`
                : ''}
              .
            </p>
          ) : null}
        </div>
      </section>

      <AccesosRapidos accesos={base.accesosRapidos} />

      {/* KPIs del mes */}
      <section>
        <TituloSeccion>{capitalizar(mesLargo(anio, mes))}</TituloSeccion>
        <div className="grid grid-cols-2 gap-2.5">
          <Kpi
            etiqueta="Balance total"
            valor={euros(datos.balance)}
            detalle="Todas las cuentas"
            icono={<Wallet className="h-3 w-3" aria-hidden />}
          />
          <Kpi
            icono={<PiggyBank className="h-3 w-3" aria-hidden />}
            etiqueta="Tasa de ahorro"
            valor={datos.tasaAhorro === null ? '—' : porcentaje(datos.tasaAhorro)}
            detalle={
              datos.tasaAhorro === null
                ? 'Aún no hay ingresos'
                : tasa.enCurso
                  ? 'De lo que entra'
                  : `De ${mesLargo(tasa.mes.anio, tasa.mes.mes).replace(/ de \d+$/, '')}, ya cerrado`
            }
            acento={
              datos.tasaAhorro !== null && datos.tasaAhorro < 0
                ? 'gasto'
                : datos.tasaAhorro !== null && datos.tasaAhorro >= 0.2
                  ? 'ahorro'
                  : undefined
            }
          />
          <Kpi
            etiqueta="Ingresos"
            valor={euros(datos.ingresos)}
            acento="ingreso"
            icono={<ArrowUpRight className="h-3 w-3" aria-hidden />}
          />
          <Kpi
            etiqueta="Gastos"
            valor={euros(datos.gastos)}
            acento="gasto"
            icono={<ArrowDownRight className="h-3 w-3" aria-hidden />}
          />
        </div>
      </section>

      {/* A dónde va el mes */}
      {proyeccion.gastado > 0 && proyeccion.fiable ? (
        <section>
          <TituloSeccion>Cómo va a acabar el mes</TituloSeccion>
          <div className="tarjeta p-4">
            <p className="text-[13px] text-[var(--color-texto-suave)]">
              A {euros(proyeccion.ritmoDiario)} al día de gasto corriente
              {proyeccion.fijosPendientes > 0
                ? `, más ${euros(proyeccion.fijosPendientes)} de recibos pendientes,`
                : ','}{' '}
              terminarás gastando
            </p>
            <p className="cifras mt-1 text-[22px] font-bold leading-tight">
              entre {euros(proyeccion.minimo)} y {euros(proyeccion.maximo)}
            </p>

            {proyeccion.ingresos > 0 ? (
              <>
                <div className="mt-3">
                  <BarraProgreso
                    valor={proyeccion.estimado / proyeccion.ingresos}
                    color={
                      proyeccion.gastaMasDeLoQueEntra
                        ? 'var(--color-gasto)'
                        : 'var(--color-ingreso)'
                    }
                    alto="h-2"
                    etiqueta="Proyección sobre los ingresos del mes"
                  />
                </div>
                <p
                  className={`mt-1.5 text-[12px] ${proyeccion.gastaMasDeLoQueEntra ? 'font-medium text-[var(--color-gasto)]' : 'text-[var(--color-texto-suave)]'}`}
                >
                  {proyeccion.gastaMasDeLoQueEntra
                    ? `Son ${euros(proyeccion.estimado - proyeccion.ingresos)} más de lo que has ingresado este mes.`
                    : `Te quedarían ${euros(proyeccion.ingresos - proyeccion.estimado)} de los ${euros(proyeccion.ingresos)} que han entrado.`}
                </p>
              </>
            ) : (
              <p className="mt-1.5 text-[12px] text-[var(--color-texto-suave)]">
                Quedan {proyeccion.diasRestantes} días de mes.
              </p>
            )}

          </div>
        </section>
      ) : null}

      {/* Mapa de calor: útil desde el primer día */}
      {proyeccion.gastado > 0 ? (
        <section>
          <TituloSeccion>Día a día</TituloSeccion>
          <div className="tarjeta p-4">
            <MapaCalor dias={dias} />
          </div>
        </section>
      ) : null}

      {/* Alertas de ritmo */}
      {presupuestos.alertas.length > 0 ? (
        <section>
          <TituloSeccion>Vas rápido</TituloSeccion>
          <ul className="flex flex-col gap-2">
            {presupuestos.alertas.map((alerta) => (
              <li
                key={alerta.categoriaId}
                className="rounded-2xl border border-[var(--color-aviso-borde)] bg-[var(--color-aviso-fondo)] p-3.5"
              >
                <div className="mb-1.5 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--color-aviso)]" aria-hidden />
                  <span className="flex-1 text-sm font-semibold text-[var(--color-aviso-texto)]">
                    {alerta.categoria}
                  </span>
                  <span className="cifras text-sm font-semibold text-[var(--color-aviso-texto)]">
                    {euros(alerta.gastado)} / {euros(alerta.presupuesto)}
                  </span>
                </div>
                <BarraProgreso
                  valor={alerta.porcentajeGastado / 100}
                  color={alerta.excedido ? 'var(--color-gasto)' : 'var(--color-aviso)'}
                  alto="h-2"
                  etiqueta={`Presupuesto de ${alerta.categoria}`}
                />
                <p className="mt-1.5 text-[11px] text-[var(--color-aviso-texto)]">
                  {porcentajeDesdePuntos(alerta.porcentajeGastado)} consumido con solo{' '}
                  {porcentajeDesdePuntos(alerta.porcentajeMes)} de mes transcurrido.
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Evolucion 6 meses */}
      <section>
        <TituloSeccion>Últimos 6 meses</TituloSeccion>
        <div className="tarjeta p-4">
          <GraficoEvolucion datos={datos.evolucion} />
        </div>
      </section>

      {/* Desglose por categoria */}
      <section>
        <TituloSeccion
          accion={
            <Link href="/movimientos" className="text-[13px] font-medium text-[var(--color-marca)]">
              Ver todo
            </Link>
          }
        >
          Gasto por categoría
        </TituloSeccion>

        {datos.categorias.length === 0 ? (
          <p className="tarjeta px-4 py-6 text-center text-sm text-[var(--color-texto-suave)]">
            Sin gastos este mes.
          </p>
        ) : (
          <div className="tarjeta p-4">
            <GraficoCategorias datos={datos.categorias} />

            {/* La lista es la codificacion secundaria: nombre + importe, nunca solo color */}
            <ul className="mt-3 flex flex-col gap-2.5">
              {datos.categorias.slice(0, 6).map((categoria) => {
                const fraccion =
                  datos.totalCategorias === 0 ? 0 : categoria.total / datos.totalCategorias;
                return (
                  <li key={categoria.nombre} className="flex items-center gap-2.5">
                    <span
                      aria-hidden
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: categoria.color }}
                    >
                      <IconoCategoria nombre={categoria.icono} className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium">
                        {categoria.nombre}
                      </span>
                      <BarraProgreso valor={fraccion} color={categoria.color} alto="h-1.5" />
                    </span>
                    <span className="cifras shrink-0 text-right">
                      <span className="block text-[13px] font-semibold">
                        {euros(categoria.total)}
                      </span>
                      <span className="block text-[11px] text-[var(--color-texto-suave)]">
                        {porcentaje(fraccion)}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      {/* Dónde se queda el dinero */}
      {comercios.length > 0 ? (
        <section>
          <TituloSeccion>Dónde gastas más</TituloSeccion>
          <ul className="tarjeta divide-y divide-[var(--color-borde)] overflow-hidden">
            {comercios.map((comercio) => (
              <li key={comercio.nombre} className="flex items-center gap-3 px-3.5 py-3">
                <span
                  aria-hidden
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-panel-suave)] text-[var(--color-texto-suave)]"
                >
                  <Store className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{comercio.nombre}</span>
                  <span className="block text-xs text-[var(--color-texto-suave)]">
                    {comercio.visitas} {comercio.visitas === 1 ? 'vez' : 'veces'} ·{' '}
                    {euros(comercio.ticketMedio)} de media
                  </span>
                </span>
                <span className="cifras shrink-0 text-[15px] font-semibold">
                  {euros(comercio.total)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Gastos hormiga */}
      {datos.hormiga.length > 0 ? (
        <section>
          <TituloSeccion>Gastos hormiga</TituloSeccion>
          <ul className="tarjeta divide-y divide-[var(--color-borde)] overflow-hidden">
            {datos.hormiga.slice(0, 5).map((gasto) => (
              <li key={gasto.comercio} className="flex items-center gap-3 px-3.5 py-3">
                <span
                  aria-hidden
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-aviso-fondo)] text-[var(--color-aviso)]"
                >
                  <Bug className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{gasto.comercio}</span>
                  <span className="block text-xs text-[var(--color-texto-suave)]">
                    {gasto.veces} veces en 30 días · {euros(gasto.media)} de media
                  </span>
                </span>
                <span className="cifras shrink-0 text-right">
                  <span className="block text-[13px] font-semibold text-[var(--color-aviso)]">
                    {euros(gasto.impactoAnual)}
                  </span>
                  <span className="block text-[11px] text-[var(--color-texto-suave)]">al año</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Recibos fijos: los conoce, solo recordamos el total */}
      {datos.recibos.length > 0 ? (
        <section>
          <TituloSeccion>Recibos fijos</TituloSeccion>
          <ul className="tarjeta divide-y divide-[var(--color-borde)] overflow-hidden">
            {datos.recibos.slice(0, 6).map((recibo) => (
              <li
                key={`${recibo.comercio}-${recibo.importe}`}
                className="flex items-center gap-3 px-3.5 py-3"
              >
                <span
                  aria-hidden
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-panel-suave)] text-[var(--color-texto-suave)]"
                >
                  <Receipt className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{recibo.comercio}</span>
                  <span className="block truncate text-xs text-[var(--color-texto-suave)]">
                    {recibo.mesesSeguidos} meses seguidos · último el{' '}
                    {formatearFecha(recibo.ultimoCobro)}
                  </span>
                </span>
                <span className="cifras shrink-0 text-[15px] font-semibold">
                  {euros(recibo.importe)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Suscripciones: esto si se puede cancelar */}
      {datos.suscripciones.length > 0 ? (
        <section>
          <TituloSeccion>Suscripciones</TituloSeccion>
          <ul className="tarjeta divide-y divide-[var(--color-borde)] overflow-hidden">
            {datos.suscripciones.slice(0, 6).map((suscripcion) => (
              <li
                key={`${suscripcion.comercio}-${suscripcion.importe}`}
                className="flex items-center gap-3 px-3.5 py-3"
              >
                <span
                  aria-hidden
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-marca-suave)] text-[var(--color-marca)]"
                >
                  <Repeat className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">
                    {suscripcion.comercio}
                  </span>
                  <span className="block text-xs text-[var(--color-texto-suave)]">
                    {suscripcion.mesesSeguidos} meses seguidos · último el{' '}
                    {formatearFecha(suscripcion.ultimoCobro)}
                  </span>
                </span>
                <span className="cifras shrink-0 text-right">
                  <span className="block text-[13px] font-semibold">
                    {euros(suscripcion.importe)}
                  </span>
                  <span className="block text-[11px] text-[var(--color-texto-suave)]">
                    {euros(suscripcion.impactoAnual)}/año
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Presupuestos con holgura */}
      {presupuestos.todos.length > 0 && presupuestos.alertas.length === 0 ? (
        <section>
          <TituloSeccion
            accion={
              <Link
                href="/ajustes/presupuestos"
                className="text-[13px] font-medium text-[var(--color-marca)]"
              >
                Editar
              </Link>
            }
          >
            Presupuestos
          </TituloSeccion>
          <div className="tarjeta p-4">
            <p className="flex items-center gap-3 text-sm">
              <TrendingUp className="h-5 w-5 shrink-0 text-[var(--color-ingreso)]" aria-hidden />
              <span>
                Todo dentro de lo previsto: {euros(presupuestos.totalGastado)} de{' '}
                {euros(presupuestos.totalPresupuestado)}.
              </span>
            </p>
            {sinPresupuesto > 0 ? (
              <p className="mt-2 border-t border-[var(--color-borde)] pt-2 text-[12px] text-[var(--color-texto-suave)]">
                Fuera de esa cuenta hay {euros(sinPresupuesto)} en categorías sin presupuesto.
              </p>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
