import { repartir } from '@/lib/dinero';
import { anioMes, enMadrid, inicioDelDia } from '@/lib/fechas';
import { normalizarTexto } from '@/lib/texto';
import { categoriaPorId } from '@/lib/almacen/consultas';
import type { BaseDatos, Movimiento } from '@/lib/almacen/tipos';

export type GastoHormiga = {
  comercio: string;
  veces: number;
  total: number;
  media: number;
  impactoAnual: number;
  ultimo: string;
};

export type SuscripcionDetectada = {
  comercio: string;
  importe: number;
  mesesSeguidos: number;
  impactoAnual: number;
  ultimoCobro: string;
  categoria: string | null;
  /**
   * Un recibo de la casa (alquiler, luz, internet) no es una
   * suscripcion: no se da de baja un martes porque te apetezca.
   */
  esRecibo: boolean;
};

/**
 * Categorias cuyos cobros mensuales son recibos de la vida, no
 * suscripciones de las que uno pueda prescindir.
 */
const CATEGORIAS_RECIBO = ['vivienda', 'suministros', 'salud', 'formacion'];

const DIAS_HORMIGA = 30;
const MESES_SUSCRIPCION = 6;
/** Dos cobros son "el mismo" si no se separan mas de un 5 %. */
const TOLERANCIA = 0.05;

function capitalizarComercio(texto: string): string {
  return texto
    .split(' ')
    .filter(Boolean)
    .map((parte) => parte.charAt(0).toUpperCase() + parte.slice(1))
    .join(' ');
}

/** Indice de mes continuo, para detectar meses consecutivos. */
function indiceMes(fecha: string): number {
  const { anio, mes } = anioMes(new Date(fecha));
  return anio * 12 + (mes - 1);
}

/**
 * Gastos hormiga: compras de menos del umbral en el mismo comercio,
 * repetidas 4 veces o mas en los ultimos 30 dias.
 */
export function detectarGastosHormiga(
  base: BaseDatos,
  referencia: Date = new Date(),
): GastoHormiga[] {
  const { umbralHormiga, minRepeticionesHormiga } = base.ajustes;
  const desde = inicioDelDia(new Date(referencia.getTime() - DIAS_HORMIGA * 86_400_000)).getTime();

  const grupos = new Map<string, { total: number; veces: number; ultimo: string }>();

  for (const movimiento of base.movimientos) {
    if (movimiento.tipo !== 'GASTO') continue;
    if (movimiento.importe >= umbralHormiga) continue;
    if (new Date(movimiento.fecha).getTime() < desde) continue;

    const clave = movimiento.comercioNorm;
    if (!clave || clave.length < 3) continue;

    const grupo = grupos.get(clave) ?? { total: 0, veces: 0, ultimo: movimiento.fecha };
    grupo.total += movimiento.importe;
    grupo.veces += 1;
    if (movimiento.fecha > grupo.ultimo) grupo.ultimo = movimiento.fecha;
    grupos.set(clave, grupo);
  }

  return [...grupos.entries()]
    .filter(([, grupo]) => grupo.veces >= minRepeticionesHormiga)
    .map(([comercio, grupo]) => ({
      comercio: capitalizarComercio(comercio),
      veces: grupo.veces,
      total: grupo.total,
      media: repartir(grupo.total, grupo.veces),
      impactoAnual: Math.round((grupo.total * 365) / DIAS_HORMIGA),
      ultimo: grupo.ultimo,
    }))
    .sort((a, b) => b.impactoAnual - a.impactoAnual);
}

/**
 * Suscripciones: el mismo comercio cobrando un importe parecido (±5 %) en
 * 2 o mas meses seguidos, como mucho una vez al mes.
 */
export function detectarSuscripciones(
  base: BaseDatos,
  referencia: Date = new Date(),
): SuscripcionDetectada[] {
  const inicio = enMadrid(referencia);
  const desde = Date.UTC(inicio.getFullYear(), inicio.getMonth() - MESES_SUSCRIPCION, 1);

  const porComercio = new Map<string, Movimiento[]>();
  for (const movimiento of base.movimientos) {
    if (movimiento.tipo !== 'GASTO') continue;
    if (new Date(movimiento.fecha).getTime() < desde) continue;
    const clave = movimiento.comercioNorm;
    if (!clave || clave.length < 3) continue;

    const lista = porComercio.get(clave) ?? [];
    lista.push(movimiento);
    porComercio.set(clave, lista);
  }

  const detectadas: SuscripcionDetectada[] = [];

  for (const [comercio, lista] of porComercio) {
    // Un comercio al que vas varias veces al mes (el super, la cafeteria)
    // no es una suscripcion aunque algunos importes coincidan.
    const mesesDelComercio = new Set(lista.map((c) => indiceMes(c.fecha))).size;
    if (lista.length / Math.max(1, mesesDelComercio) > 1.5) continue;

    // Agrupa los cobros del comercio por importe parecido.
    const grupos: { referencia: number; cobros: Movimiento[] }[] = [];
    for (const movimiento of lista) {
      const grupo = grupos.find(
        (g) => Math.abs(movimiento.importe - g.referencia) <= g.referencia * TOLERANCIA,
      );
      if (grupo) grupo.cobros.push(movimiento);
      else grupos.push({ referencia: movimiento.importe, cobros: [movimiento] });
    }

    for (const grupo of grupos) {
      const meses = [...new Set(grupo.cobros.map((c) => indiceMes(c.fecha)))].sort((a, b) => a - b);

      let mejorRacha = 1;
      let racha = 1;
      for (let i = 1; i < meses.length; i++) {
        racha = meses[i] === meses[i - 1]! + 1 ? racha + 1 : 1;
        if (racha > mejorRacha) mejorRacha = racha;
      }
      if (mejorRacha < 2) continue;
      // Una suscripcion se cobra una vez al mes.
      if (grupo.cobros.length / meses.length > 1.34) continue;

      const total = grupo.cobros.reduce((acc, cobro) => acc + cobro.importe, 0);
      const media = repartir(total, grupo.cobros.length);
      const ultimo = grupo.cobros.reduce((a, b) => (a.fecha > b.fecha ? a : b));

      const categoria = categoriaPorId(base, ultimo.categoriaId);

      // Tambien es recibo lo que el usuario ya ha declarado como gasto
      // recurrente: lo conoce, no hace falta descubrirselo.
      const declarado = base.recurrentes.some(
        (recurrente) =>
          recurrente.activo &&
          normalizarTexto(ultimo.concepto).includes(normalizarTexto(recurrente.nombre)),
      );

      detectadas.push({
        comercio: capitalizarComercio(comercio),
        importe: media,
        mesesSeguidos: mejorRacha,
        impactoAnual: media * 12,
        ultimoCobro: ultimo.fecha,
        categoria: categoria?.nombre ?? null,
        esRecibo:
          declarado || (categoria ? CATEGORIAS_RECIBO.includes(categoria.nombreNorm) : false),
      });
    }
  }

  return detectadas.sort((a, b) => b.impactoAnual - a.impactoAnual);
}
