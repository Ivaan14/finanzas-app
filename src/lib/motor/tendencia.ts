/**
 * Lecturas que miran el mes como una pelicula, no como una foto: a donde
 * va el gasto, en que dias se concentra y donde se queda el dinero.
 */

import { repartir } from '@/lib/dinero';
import {
  anioMes,
  diaDelMes,
  diasDelMes,
  diasRestantesDelMes,
  enMadrid,
  inicioDelDia,
  rangoMes,
} from '@/lib/fechas';
import type { BaseDatos } from '@/lib/almacen/tipos';
import { normalizarTexto } from '@/lib/texto';

export type ProyeccionMes = {
  /** Lo gastado hasta hoy, en centimos. */
  gastado: number;
  /** Media diaria del gasto variable (sin contar recibos fijos). */
  ritmoDiario: number;
  /** Recibos fijos que faltan por pasar este mes. */
  fijosPendientes: number;
  /** Con menos de 3 dias de mes la estimacion no vale nada. */
  fiable: boolean;
  /** Estimacion central de como acabara el mes. */
  estimado: number;
  /** Banda baja y alta de la estimacion. */
  minimo: number;
  maximo: number;
  diasTranscurridos: number;
  diasRestantes: number;
  /** Ingresos del mes, para comparar peras con peras. */
  ingresos: number;
  /** true si va camino de gastar mas de lo que entra. */
  gastaMasDeLoQueEntra: boolean;
};

/**
 * Proyecta el cierre del mes.
 *
 * Los recibos fijos no se extrapolan: el alquiler se paga una vez, no
 * todos los dias. Se separan del gasto variable, se proyecta solo este
 * ultimo con su media diaria, y se suman aparte los fijos que faltan.
 * Sin esa distincion, el dia 2 del mes la estimacion se dispara.
 */
export function proyectarMes(base: BaseDatos, referencia: Date = new Date()): ProyeccionMes {
  const diasTranscurridos = diaDelMes(referencia);
  const diasRestantes = diasRestantesDelMes(referencia) - 1;

  const porDia = gastoPorDia(base, referencia);
  const gastado = porDia.reduce((acc, dia) => acc + dia.total, 0);

  const { anio, mes } = anioMes(referencia);
  const { desde, hasta } = rangoMes(anio, mes);
  const gastosDelMes = base.movimientos.filter((movimiento) => {
    if (movimiento.tipo !== 'GASTO') return false;
    const momento = new Date(movimiento.fecha).getTime();
    return momento >= desde.getTime() && momento < hasta.getTime();
  });

  // Reparte lo gastado entre fijo (encaja con un recurrente) y variable.
  const recurrentes = base.recurrentes.filter((r) => r.activo && r.tipo === 'GASTO');
  const esFijo = (concepto: string, importe: number) =>
    recurrentes.some(
      (recurrente) =>
        normalizarTexto(concepto).includes(normalizarTexto(recurrente.nombre)) &&
        Math.abs(importe - recurrente.importe) <= recurrente.importe * 0.1,
    );

  let fijosPagados = 0;
  const variablePorDia = new Array<number>(diasTranscurridos).fill(0);

  for (const movimiento of gastosDelMes) {
    if (esFijo(movimiento.concepto, movimiento.importe)) {
      fijosPagados += movimiento.importe;
      continue;
    }
    const dia = enMadrid(new Date(movimiento.fecha)).getDate();
    if (dia <= diasTranscurridos) {
      variablePorDia[dia - 1] = (variablePorDia[dia - 1] ?? 0) + movimiento.importe;
    }
  }

  const gastoVariable = variablePorDia.reduce((acc, valor) => acc + valor, 0);
  const ritmoDiario = repartir(gastoVariable, Math.max(1, diasTranscurridos));

  // Recibos que aún no han pasado este mes.
  const fijosPendientes = recurrentes
    .filter((recurrente) => recurrente.diaDelMes > diasTranscurridos)
    .filter(
      (recurrente) =>
        !gastosDelMes.some(
          (movimiento) =>
            normalizarTexto(movimiento.concepto).includes(normalizarTexto(recurrente.nombre)) &&
            Math.abs(movimiento.importe - recurrente.importe) <= recurrente.importe * 0.1,
        ),
    )
    .reduce((acc, recurrente) => acc + recurrente.importe, 0);

  const estimado = gastado + fijosPendientes + ritmoDiario * diasRestantes;

  // Horquilla: desviacion del gasto variable diario, con un suelo del 8 %
  // para no prometer una precision que no existe.
  const media = gastoVariable / Math.max(1, diasTranscurridos);
  const varianza =
    diasTranscurridos > 1
      ? variablePorDia.reduce((acc, valor) => acc + (valor - media) ** 2, 0) /
        (diasTranscurridos - 1)
      : 0;
  const margen = Math.max(
    Math.round(Math.sqrt(varianza) * Math.sqrt(Math.max(1, diasRestantes))),
    Math.round(estimado * 0.08),
  );

  // Se compara con los ingresos del mes: los presupuestos solo cubren
  // algunas categorias, asi que medir el gasto total contra ellos
  // exagera el desvio.
  const ingresos = base.movimientos
    .filter((movimiento) => {
      if (movimiento.tipo !== 'INGRESO') return false;
      const momento = new Date(movimiento.fecha).getTime();
      return momento >= desde.getTime() && momento < hasta.getTime();
    })
    .reduce((acc, movimiento) => acc + movimiento.importe, 0);

  return {
    gastado,
    ritmoDiario,
    fijosPendientes,
    fiable: diasTranscurridos >= 3,
    estimado,
    minimo: Math.max(gastado, estimado - margen),
    maximo: estimado + margen,
    diasTranscurridos,
    diasRestantes,
    ingresos,
    gastaMasDeLoQueEntra: ingresos > 0 && estimado > ingresos,
  };
}

export type DiaDelMes = {
  /** 1-31. */
  dia: number;
  total: number;
  /** Dia de la semana, 0 = lunes. */
  diaSemana: number;
  futuro: boolean;
};

/** Gasto de cada dia del mes, para el mapa de calor. */
export function gastoPorDia(base: BaseDatos, referencia: Date = new Date()): DiaDelMes[] {
  const { anio, mes } = anioMes(referencia);
  const { desde, hasta } = rangoMes(anio, mes);
  const total = diasDelMes(referencia);
  const hoy = diaDelMes(referencia);

  const sumas = new Array<number>(total + 1).fill(0);

  for (const movimiento of base.movimientos) {
    if (movimiento.tipo !== 'GASTO') continue;
    const momento = new Date(movimiento.fecha).getTime();
    if (momento < desde.getTime() || momento >= hasta.getTime()) continue;
    const dia = enMadrid(new Date(movimiento.fecha)).getDate();
    sumas[dia] = (sumas[dia] ?? 0) + movimiento.importe;
  }

  return Array.from({ length: total }, (_, indice) => {
    const dia = indice + 1;
    const fecha = enMadrid(new Date(desde.getTime()));
    fecha.setDate(dia);
    return {
      dia,
      total: sumas[dia] ?? 0,
      // getDay(): 0 = domingo. Lo pasamos a 0 = lunes, como el calendario de aquí.
      diaSemana: (fecha.getDay() + 6) % 7,
      futuro: dia > hoy,
    };
  });
}

export type Comercio = {
  nombre: string;
  total: number;
  visitas: number;
  ticketMedio: number;
};

/** Donde se queda el dinero: total, visitas y ticket medio por comercio. */
export function topComercios(
  base: BaseDatos,
  referencia: Date = new Date(),
  cuantos = 5,
): Comercio[] {
  const { anio, mes } = anioMes(referencia);
  const { desde, hasta } = rangoMes(anio, mes);
  const grupos = new Map<string, { total: number; visitas: number; nombres: Map<string, number> }>();

  for (const movimiento of base.movimientos) {
    if (movimiento.tipo !== 'GASTO') continue;
    const momento = new Date(movimiento.fecha).getTime();
    if (momento < desde.getTime() || momento >= hasta.getTime()) continue;

    const clave = movimiento.comercioNorm;
    if (!clave || clave.length < 3) continue;

    const grupo = grupos.get(clave) ?? { total: 0, visitas: 0, nombres: new Map() };
    grupo.total += movimiento.importe;
    grupo.visitas += 1;
    // Guarda como se escribe de verdad, para no enseñar el texto normalizado.
    grupo.nombres.set(movimiento.concepto, (grupo.nombres.get(movimiento.concepto) ?? 0) + 1);
    grupos.set(clave, grupo);
  }

  return [...grupos.values()]
    .map((grupo) => ({
      nombre: [...grupo.nombres.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—',
      total: grupo.total,
      visitas: grupo.visitas,
      ticketMedio: repartir(grupo.total, grupo.visitas),
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, cuantos);
}

export type Racha = {
  /** Dias seguidos, terminando ayer, sin pasarse del limite diario. */
  dias: number;
  /** Centimos al dia que se toman como limite. */
  limiteDiario: number;
  /** Si hoy va camino de romperla. */
  hoyEnRiesgo: boolean;
  gastoHoy: number;
};

/**
 * Racha de dias seguidos gastando por debajo del margen diario seguro,
 * que es el numero que la app propone como limite del dia a dia.
 *
 * Hoy no cuenta hasta que termine: solo se avisa si ya va camino de
 * romperla.
 */
export function calcularRacha(
  base: BaseDatos,
  limiteDiario: number,
  referencia: Date = new Date(),
): Racha {
  if (limiteDiario <= 0) {
    return { dias: 0, limiteDiario: 0, hoyEnRiesgo: false, gastoHoy: 0 };
  }

  const porDia = new Map<string, number>();
  let primerDia = Number.POSITIVE_INFINITY;

  for (const movimiento of base.movimientos) {
    if (movimiento.tipo !== 'GASTO') continue;
    const inicio = inicioDelDia(new Date(movimiento.fecha));
    porDia.set(inicio.toISOString().slice(0, 10), (porDia.get(inicio.toISOString().slice(0, 10)) ?? 0) + movimiento.importe);
    primerDia = Math.min(primerDia, inicio.getTime());
  }

  // Sin movimientos no hay racha: los dias vacios de antes de empezar no
  // son dias de contencion, son dias sin datos.
  if (!Number.isFinite(primerDia)) {
    return { dias: 0, limiteDiario, hoyEnRiesgo: false, gastoHoy: 0 };
  }

  const clave = (desplazamiento: number) =>
    inicioDelDia(new Date(referencia.getTime() - desplazamiento * 86_400_000))
      .toISOString()
      .slice(0, 10);

  let dias = 0;
  for (let atras = 1; atras <= 120; atras++) {
    const inicio = inicioDelDia(new Date(referencia.getTime() - atras * 86_400_000));
    // La racha no puede empezar antes del primer gasto registrado.
    if (inicio.getTime() < primerDia) break;
    if ((porDia.get(clave(atras)) ?? 0) > limiteDiario) break;
    dias++;
  }

  const gastoHoy = porDia.get(clave(0)) ?? 0;

  return { dias, limiteDiario, hoyEnRiesgo: gastoHoy > limiteDiario, gastoHoy };
}
