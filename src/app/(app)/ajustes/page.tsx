'use client';

import {
  CalendarClock,
  ChevronRight,
  Download,
  FileSpreadsheet,
  PiggyBank,
  Sparkles,
  Tags,
  Target,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';

import { Cabecera } from '@/components/cabecera';
import { Boton } from '@/components/ui/boton';
import { CampoImporte, CampoInterruptor, CampoSelect, CampoTexto } from '@/components/ui/campos';
import { MensajeError, MensajeExito } from '@/components/ui/estados';
import { cx } from '@/components/ui/estilos';
import { TituloSeccion } from '@/components/ui/tarjeta';
import { instantanea, reemplazar, useBaseDatos } from '@/lib/almacen/almacen';
import { borrarDatosDemo, guardarAjustes } from '@/lib/almacen/acciones';
import { cargarDatosDemo } from '@/lib/almacen/demo';
import { aTextoImporte, parsearImporte } from '@/lib/dinero';
import type { BaseDatos } from '@/lib/almacen/tipos';

import { SelectorTema } from '@/components/selector-tema';
import { anotarCopia } from '@/lib/almacen/diagnostico';

import { EstadoAlmacenamiento } from './estado-almacen';
import { GuiaAtajo } from './guia-atajo';
import { GuiaInstalar } from './guia-instalar';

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
  {
    href: '/ajustes/rapidos',
    titulo: 'Gasto en 1 toque',
    detalle: 'Botones para tus gastos de siempre',
    Icono: Zap,
  },
  { href: '/huchas', titulo: 'Huchas', detalle: 'Metas de ahorro', Icono: PiggyBank },
] as const;

export default function PaginaAjustes() {
  const base = useBaseDatos();
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const demo = base.movimientos.filter((movimiento) => movimiento.esDemo).length;

  function guardar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const datos = new FormData(evento.currentTarget);
    const umbral = parsearImporte(String(datos.get('umbralHormiga') ?? '10'));
    if (umbral === null) {
      setError('El umbral de gasto hormiga no es válido');
      return;
    }

    guardarAjustes({
      redondeoActivo: datos.get('redondeoActivo') === 'on',
      huchaPrincipalId: String(datos.get('huchaPrincipalId') ?? '') || null,
      cuentaPagosId: String(datos.get('cuentaPagosId') ?? '') || null,
      umbralHormiga: umbral,
      minRepeticionesHormiga: Number(datos.get('minRepeticionesHormiga') ?? 4) || 4,
      margenAlertaRitmo: Number(datos.get('margenAlertaRitmo') ?? 20) || 20,
    });
    setMensaje('Ajustes guardados');
  }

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
          <TituloSeccion>Aspecto</TituloSeccion>
          <SelectorTema />
        </section>

        <section>
          <TituloSeccion>Comportamiento</TituloSeccion>
          <form onSubmit={guardar} className="flex flex-col gap-3">
            <CampoInterruptor
              nombre="redondeoActivo"
              etiqueta="Redondeo automático"
              ayuda="Al añadir un gasto redondea al euro superior y la diferencia va a la hucha principal."
              activoInicial={base.ajustes.redondeoActivo}
            />

            <div className="tarjeta flex flex-col gap-4 p-4">
              <CampoSelect
                nombre="cuentaPagosId"
                etiqueta="Cuenta de los pagos del móvil"
                opciones={base.cuentas
                  .filter((cuenta) => cuenta.activa)
                  .map((cuenta) => ({ valor: cuenta.id, etiqueta: cuenta.nombre }))}
                valorInicial={base.ajustes.cuentaPagosId ?? ''}
                vacio="La primera cuenta corriente"
                ayuda="Donde se apuntan los gastos que llegan desde el Atajo del iPhone."
              />
              <CampoSelect
                nombre="huchaPrincipalId"
                etiqueta="Hucha principal"
                opciones={base.huchas
                  .filter((hucha) => !hucha.archivada)
                  .map((hucha) => ({ valor: hucha.id, etiqueta: hucha.nombre }))}
                valorInicial={base.ajustes.huchaPrincipalId ?? ''}
                vacio="Sin hucha principal"
                ayuda="Destino del redondeo."
              />
              <div className="grid grid-cols-2 gap-3">
                <CampoImporte
                  nombre="umbralHormiga"
                  etiqueta="Gasto hormiga hasta"
                  valorInicial={aTextoImporte(base.ajustes.umbralHormiga)}
                />
                <CampoTexto
                  nombre="minRepeticionesHormiga"
                  etiqueta="Repeticiones mínimas"
                  tipo="number"
                  valorInicial={base.ajustes.minRepeticionesHormiga}
                />
              </div>
              <CampoTexto
                nombre="margenAlertaRitmo"
                etiqueta="Margen de alerta (puntos)"
                tipo="number"
                valorInicial={base.ajustes.margenAlertaRitmo}
                ayuda="Salta la alerta si el consumo supera el % de mes transcurrido más este margen."
              />
            </div>

            {error ? <MensajeError>{error}</MensajeError> : null}
            {mensaje ? <MensajeExito>{mensaje}</MensajeExito> : null}

            <Boton type="submit">Guardar ajustes</Boton>
          </form>
        </section>

        <section>
          <TituloSeccion>Pagos automáticos</TituloSeccion>
          <GuiaAtajo />
        </section>

        <section>
          <GuiaInstalar />
        </section>

        <section>
          <TituloSeccion>Estado del almacenamiento</TituloSeccion>
          <EstadoAlmacenamiento />
        </section>

        <section>
          <TituloSeccion>Copia de seguridad</TituloSeccion>
          <CopiaSeguridad base={base} />
        </section>

        <section>
          <TituloSeccion>Datos de prueba</TituloSeccion>
          <DatosPrueba cantidad={demo} />
        </section>
      </div>
    </>
  );
}

function CopiaSeguridad({ base }: { base: BaseDatos }) {
  const entrada = useRef<HTMLInputElement>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function exportar() {
    const contenido = JSON.stringify(instantanea(), null, 2);
    const url = URL.createObjectURL(new Blob([contenido], { type: 'application/json' }));
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `finanzas-${new Date().toISOString().slice(0, 10)}.json`;
    enlace.click();
    URL.revokeObjectURL(url);
    anotarCopia();
    setAviso('Copia descargada');
  }

  async function importar(evento: React.ChangeEvent<HTMLInputElement>) {
    const fichero = evento.target.files?.[0];
    if (!fichero) return;
    setError(null);
    setAviso(null);

    if (!window.confirm('Esto sustituye TODOS tus datos actuales por los del fichero. ¿Seguro?')) {
      evento.target.value = '';
      return;
    }

    try {
      reemplazar(JSON.parse(await fichero.text()));
      setAviso('Datos restaurados');
    } catch {
      setError('El fichero no es una copia válida de esta app');
    }
    evento.target.value = '';
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="rounded-xl bg-[var(--color-aviso-fondo)] px-3.5 py-3 text-[13px] text-[var(--color-aviso-texto)]">
        Tus datos viven solo en este dispositivo. Si borras los datos del navegador, se pierden.
        Descarga una copia de vez en cuando. Ahora mismo guardas {base.movimientos.length}{' '}
        movimientos.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Boton variante="secundario" onClick={exportar}>
          <Download className="h-4 w-4" aria-hidden />
          Descargar copia
        </Boton>
        <Boton variante="secundario" onClick={() => entrada.current?.click()}>
          <Upload className="h-4 w-4" aria-hidden />
          Restaurar
        </Boton>
      </div>
      <input
        ref={entrada}
        type="file"
        accept="application/json,.json"
        onChange={importar}
        className="sr-only"
      />
      {aviso ? <MensajeExito>{aviso}</MensajeExito> : null}
      {error ? <MensajeError>{error}</MensajeError> : null}
    </div>
  );
}

function DatosPrueba({ cantidad }: { cantidad: number }) {
  const [aviso, setAviso] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-2">
      {cantidad > 0 ? (
        <p className="rounded-xl bg-[var(--color-panel-suave)] px-3.5 py-2.5 text-[13px]">
          Tienes {cantidad} movimientos de prueba.
        </p>
      ) : (
        <p className="px-1 text-[13px] text-[var(--color-texto-suave)]">
          Carga tres meses de datos inventados para ver cómo funciona todo.
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Boton
          variante="secundario"
          onClick={() => {
            cargarDatosDemo();
            setAviso('Datos de prueba cargados');
          }}
        >
          <Sparkles className="h-4 w-4" aria-hidden />
          Cargar prueba
        </Boton>
        <Boton
          variante="secundario"
          className={cx(cantidad === 0 && 'opacity-50')}
          onClick={() => {
            if (cantidad === 0) return;
            if (!window.confirm('¿Borrar todos los datos de prueba? Lo que hayas creado tú se queda.')) return;
            const borrado = borrarDatosDemo();
            setAviso(`Borrados ${borrado.movimientos} movimientos y ${borrado.cuentas} cuentas.`);
          }}
        >
          <Trash2 className="h-4 w-4" aria-hidden />
          Borrar prueba
        </Boton>
      </div>

      {aviso ? <MensajeExito>{aviso}</MensajeExito> : null}
    </div>
  );
}
