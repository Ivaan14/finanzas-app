'use client';

/** Cambios sobre el documento. Cada funcion deja los datos coherentes. */

import { calcularRedondeo } from '@/lib/dinero';
import { inicioDelDia } from '@/lib/fechas';
import { normalizarComercio, normalizarTexto } from '@/lib/texto';

import { actualizar, instantanea } from './almacen';
import { pedirPersistencia } from './diagnostico';
import { nuevoId } from './base';
import { categorizarPorReglas, cuentaDePagos } from './consultas';
import type {
  AccesoRapido,
  Ajustes,
  BaseDatos,
  Categoria,
  Cuenta,
  GastoRecurrente,
  Hucha,
  Movimiento,
  ReglaCategoria,
} from './tipos';

/** fecha + importe + concepto normalizado: avisa de duplicados al importar. */
export function hashMovimiento(fecha: Date, importe: number, concepto: string): string {
  const dia = inicioDelDia(fecha).toISOString().slice(0, 10);
  return `${dia}|${importe}|${normalizarTexto(concepto)}`;
}

// ---------- Cuentas ----------

export type DatosCuenta = Omit<Cuenta, 'id' | 'creadaEn' | 'esDemo' | 'orden'>;

export function crearCuenta(datos: DatosCuenta): string {
  const id = nuevoId();
  // Con la primera cuenta el usuario ya tiene algo que perder: es el
  // momento de pedirle al navegador que no borre los datos.
  if (instantanea().cuentas.length === 0) void pedirPersistencia();
  actualizar((base) => ({
    ...base,
    cuentas: [
      ...base.cuentas,
      { ...datos, id, orden: base.cuentas.length, esDemo: false, creadaEn: new Date().toISOString() },
    ],
  }));
  return id;
}

export function editarCuenta(id: string, datos: DatosCuenta): void {
  actualizar((base) => ({
    ...base,
    cuentas: base.cuentas.map((cuenta) => (cuenta.id === id ? { ...cuenta, ...datos } : cuenta)),
  }));
}

/** Borra la cuenta y todo lo que colgaba de ella. */
export function borrarCuenta(id: string): void {
  actualizar((base) => ({
    ...base,
    cuentas: base.cuentas.filter((cuenta) => cuenta.id !== id),
    movimientos: base.movimientos.filter(
      (movimiento) => movimiento.cuentaId !== id && movimiento.cuentaDestinoId !== id,
    ),
    recurrentes: base.recurrentes.filter((recurrente) => recurrente.cuentaId !== id),
    huchas: base.huchas.map((hucha) =>
      hucha.cuentaId === id ? { ...hucha, cuentaId: null } : hucha,
    ),
  }));
}

export function contarMovimientosDeCuenta(id: string): number {
  return instantanea().movimientos.filter(
    (movimiento) => movimiento.cuentaId === id || movimiento.cuentaDestinoId === id,
  ).length;
}

// ---------- Movimientos ----------

export type DatosMovimiento = {
  fecha: Date;
  importe: number;
  tipo: Movimiento['tipo'];
  concepto: string;
  notas: string | null;
  cuentaId: string;
  cuentaDestinoId: string | null;
  categoriaId: string | null;
  huchaId: string | null;
};

function construirMovimiento(datos: DatosMovimiento, origen: Movimiento['origen']): Movimiento {
  const esTransferencia = datos.tipo === 'TRANSFERENCIA';

  // Si es un gasto y no se ha elegido categoria, la deciden las reglas.
  let categoriaId = datos.categoriaId;
  if (!esTransferencia && !categoriaId && datos.tipo === 'GASTO') {
    categoriaId = categorizarPorReglas(instantanea(), datos.concepto)?.categoriaId ?? null;
  }

  return {
    id: nuevoId(),
    fecha: datos.fecha.toISOString(),
    importe: datos.importe,
    tipo: datos.tipo,
    concepto: datos.concepto,
    comercioNorm: normalizarComercio(datos.concepto) || null,
    notas: datos.notas,
    origen,
    esDemo: false,
    cuentaId: datos.cuentaId,
    cuentaDestinoId: esTransferencia ? datos.cuentaDestinoId : null,
    categoriaId: esTransferencia ? null : categoriaId,
    huchaId: esTransferencia ? datos.huchaId : null,
    hashDedupe: hashMovimiento(datos.fecha, datos.importe, datos.concepto),
    creadoEn: new Date().toISOString(),
  };
}

export function crearMovimiento(datos: DatosMovimiento): string {
  const movimiento = construirMovimiento(datos, 'MANUAL');
  actualizar((base) => ({ ...base, movimientos: [movimiento, ...base.movimientos] }));
  return movimiento.id;
}

export function editarMovimiento(id: string, datos: DatosMovimiento): void {
  actualizar((base) => ({
    ...base,
    movimientos: base.movimientos.map((movimiento) =>
      movimiento.id === id
        ? { ...construirMovimiento(datos, movimiento.origen), id, creadoEn: movimiento.creadoEn, esDemo: movimiento.esDemo }
        : movimiento,
    ),
  }));
}

export function borrarMovimiento(id: string): void {
  actualizar((base) => ({
    ...base,
    movimientos: base.movimientos.filter((movimiento) => movimiento.id !== id),
  }));
}

/** Alta en bloque desde el importador de CSV. */
export function importarMovimientos(
  filas: { fecha: Date; importe: number; tipo: 'GASTO' | 'INGRESO'; concepto: string; categoriaId: string | null }[],
  cuentaId: string,
): number {
  if (filas.length === 0) return 0;

  const nuevos = filas.map((fila) =>
    construirMovimiento(
      {
        fecha: fila.fecha,
        importe: fila.importe,
        tipo: fila.tipo,
        concepto: fila.concepto,
        notas: null,
        cuentaId,
        cuentaDestinoId: null,
        categoriaId: fila.categoriaId,
        huchaId: null,
      },
      'CSV',
    ),
  );

  actualizar((base) => ({ ...base, movimientos: [...nuevos, ...base.movimientos] }));
  return nuevos.length;
}

/**
 * Registra un gasto como lo haria el pago de una tarjeta: categoriza por
 * reglas y, si el redondeo esta activo, aparta la vuelta en la hucha.
 */
export function registrarGastoRapido(datos: {
  comercio: string;
  importe: number;
  cuentaId: string;
  fecha?: Date;
}): { movimientoId: string; categoriaId: string | null; redondeo: number } {
  const base = instantanea();
  const coincidencia = categorizarPorReglas(base, datos.comercio);
  const sinCategoria = base.categorias.find((categoria) => categoria.esSinCategoria);
  const fecha = datos.fecha ?? new Date();

  const gasto = construirMovimiento(
    {
      fecha,
      importe: datos.importe,
      tipo: 'GASTO',
      concepto: datos.comercio,
      notas: null,
      cuentaId: datos.cuentaId,
      cuentaDestinoId: null,
      categoriaId: coincidencia?.categoriaId ?? sinCategoria?.id ?? null,
      huchaId: null,
    },
    'MANUAL',
  );

  const nuevos: Movimiento[] = [gasto];
  let vuelta = 0;

  if (base.ajustes.redondeoActivo) {
    vuelta = calcularRedondeo(datos.importe);
    const hucha = base.huchas.find(
      (h) => !h.archivada && (h.id === base.ajustes.huchaPrincipalId || h.esPrincipal),
    );

    if (vuelta > 0 && hucha?.cuentaId && hucha.cuentaId !== datos.cuentaId) {
      nuevos.push(
        construirMovimiento(
          {
            fecha,
            importe: vuelta,
            tipo: 'TRANSFERENCIA',
            concepto: `Redondeo de ${datos.comercio}`,
            notas: null,
            cuentaId: datos.cuentaId,
            cuentaDestinoId: hucha.cuentaId,
            categoriaId: null,
            huchaId: hucha.id,
          },
          'REDONDEO',
        ),
      );
    } else {
      vuelta = 0;
    }
  }

  actualizar((base) => ({ ...base, movimientos: [...nuevos, ...base.movimientos] }));

  return {
    movimientoId: gasto.id,
    categoriaId: gasto.categoriaId,
    redondeo: vuelta,
  };
}

// ---------- Huchas ----------

export type DatosHucha = Omit<Hucha, 'id' | 'creadaEn' | 'esDemo'>;

function fijarPrincipal(base: BaseDatos, id: string): BaseDatos {
  return {
    ...base,
    huchas: base.huchas.map((hucha) => ({ ...hucha, esPrincipal: hucha.id === id })),
    ajustes: { ...base.ajustes, huchaPrincipalId: id },
  };
}

export function crearHucha(datos: DatosHucha): string {
  const id = nuevoId();
  actualizar((base) => {
    const siguiente: BaseDatos = {
      ...base,
      huchas: [...base.huchas, { ...datos, id, esDemo: false, creadaEn: new Date().toISOString() }],
    };
    return datos.esPrincipal ? fijarPrincipal(siguiente, id) : siguiente;
  });
  return id;
}

export function editarHucha(id: string, datos: DatosHucha): void {
  actualizar((base) => {
    const siguiente: BaseDatos = {
      ...base,
      huchas: base.huchas.map((hucha) => (hucha.id === id ? { ...hucha, ...datos } : hucha)),
    };
    return datos.esPrincipal ? fijarPrincipal(siguiente, id) : siguiente;
  });
}

export function borrarHucha(id: string): void {
  actualizar((base) => ({
    ...base,
    huchas: base.huchas.filter((hucha) => hucha.id !== id),
    // Los movimientos se quedan: solo pierden la referencia.
    movimientos: base.movimientos.map((movimiento) =>
      movimiento.huchaId === id ? { ...movimiento, huchaId: null } : movimiento,
    ),
    ajustes:
      base.ajustes.huchaPrincipalId === id
        ? { ...base.ajustes, huchaPrincipalId: null }
        : base.ajustes,
  }));
}

/** Mete o saca dinero de una hucha con un traspaso entre cuentas. */
export function moverEnHucha(datos: {
  huchaId: string;
  importe: number;
  cuentaOrigenId: string;
  retirar: boolean;
}): { ok: true } | { ok: false; error: string } {
  const base = instantanea();
  const hucha = base.huchas.find((h) => h.id === datos.huchaId);
  if (!hucha) return { ok: false, error: 'La hucha ya no existe' };
  if (!hucha.cuentaId) {
    return { ok: false, error: 'Asigna primero una cuenta a la hucha para poder mover dinero.' };
  }
  if (hucha.cuentaId === datos.cuentaOrigenId) {
    return { ok: false, error: 'Elige una cuenta distinta a la de la hucha' };
  }

  crearMovimiento({
    fecha: new Date(),
    importe: datos.importe,
    tipo: 'TRANSFERENCIA',
    concepto: datos.retirar ? `Retirada de ${hucha.nombre}` : `Aportación a ${hucha.nombre}`,
    notas: null,
    cuentaId: datos.retirar ? hucha.cuentaId : datos.cuentaOrigenId,
    cuentaDestinoId: datos.retirar ? datos.cuentaOrigenId : hucha.cuentaId,
    categoriaId: null,
    huchaId: hucha.id,
  });

  return { ok: true };
}

// ---------- Presupuestos y objetivo ----------

/** Guarda de golpe el presupuesto de cada categoria. 0 o null = sin limite. */
export function guardarPresupuestos(valores: Map<string, number | null>): void {
  actualizar((base) => {
    const presupuestos = base.presupuestos.filter((presupuesto) => {
      const nuevo = valores.get(presupuesto.categoriaId);
      return nuevo === undefined;
    });

    for (const [categoriaId, importe] of valores) {
      if (importe === null || importe <= 0) continue;
      const existente = base.presupuestos.find((p) => p.categoriaId === categoriaId);
      presupuestos.push({
        id: existente?.id ?? nuevoId(),
        categoriaId,
        importeMensual: importe,
        activo: true,
      });
    }

    return { ...base, presupuestos };
  });
}

export function guardarObjetivoAhorro(anio: number, mes: number, importe: number | null): void {
  actualizar((base) => {
    const resto = base.objetivos.filter((o) => !(o.anio === anio && o.mes === mes));
    if (importe === null || importe <= 0) return { ...base, objetivos: resto };
    return {
      ...base,
      objetivos: [...resto, { id: nuevoId(), anio, mes, importe, esDemo: false }],
    };
  });
}

// ---------- Recurrentes ----------

export type DatosRecurrente = Omit<GastoRecurrente, 'id' | 'esDemo'>;

export function crearRecurrente(datos: DatosRecurrente): void {
  actualizar((base) => ({
    ...base,
    recurrentes: [...base.recurrentes, { ...datos, id: nuevoId(), esDemo: false }],
  }));
}

export function alternarRecurrente(id: string, activo: boolean): void {
  actualizar((base) => ({
    ...base,
    recurrentes: base.recurrentes.map((recurrente) =>
      recurrente.id === id ? { ...recurrente, activo } : recurrente,
    ),
  }));
}

export function borrarRecurrente(id: string): void {
  actualizar((base) => ({
    ...base,
    recurrentes: base.recurrentes.filter((recurrente) => recurrente.id !== id),
  }));
}

// ---------- Reglas ----------

export function crearRegla(datos: {
  palabraClave: string;
  categoriaId: string;
  prioridad: number;
}): { ok: true } | { ok: false; error: string } {
  const palabraClaveNorm = normalizarTexto(datos.palabraClave);
  const base = instantanea();

  const repetida = base.reglas.some(
    (regla) =>
      regla.palabraClaveNorm === palabraClaveNorm && regla.categoriaId === datos.categoriaId,
  );
  if (repetida) return { ok: false, error: 'Esa palabra ya está asignada a esa categoría' };

  const regla: ReglaCategoria = {
    id: nuevoId(),
    palabraClave: datos.palabraClave,
    palabraClaveNorm,
    prioridad: datos.prioridad,
    activa: true,
    categoriaId: datos.categoriaId,
  };

  actualizar((base) => ({ ...base, reglas: [...base.reglas, regla] }));
  return { ok: true };
}

export function alternarRegla(id: string, activa: boolean): void {
  actualizar((base) => ({
    ...base,
    reglas: base.reglas.map((regla) => (regla.id === id ? { ...regla, activa } : regla)),
  }));
}

export function borrarRegla(id: string): void {
  actualizar((base) => ({
    ...base,
    reglas: base.reglas.filter((regla) => regla.id !== id),
  }));
}

/** Recategoriza los gastos sin categoria aplicando las reglas activas. */
export function reaplicarReglas(): number {
  const base = instantanea();
  const sinCategoria = base.categorias.find((categoria) => categoria.esSinCategoria);
  let cambiados = 0;

  const movimientos = base.movimientos.map((movimiento) => {
    if (movimiento.tipo !== 'GASTO') return movimiento;
    const vacia = !movimiento.categoriaId || movimiento.categoriaId === sinCategoria?.id;
    if (!vacia) return movimiento;

    const coincidencia = categorizarPorReglas(base, movimiento.concepto);
    if (!coincidencia) return movimiento;

    cambiados++;
    return { ...movimiento, categoriaId: coincidencia.categoriaId };
  });

  if (cambiados > 0) actualizar((actual) => ({ ...actual, movimientos }));
  return cambiados;
}

// ---------- Categorias y ajustes ----------

export function crearCategoria(datos: Omit<Categoria, 'id' | 'nombreNorm'>): string {
  const id = nuevoId();
  actualizar((base) => ({
    ...base,
    categorias: [...base.categorias, { ...datos, id, nombreNorm: normalizarTexto(datos.nombre) }],
  }));
  return id;
}

export function guardarAjustes(datos: Ajustes): void {
  actualizar((base) => {
    const siguiente: BaseDatos = { ...base, ajustes: datos };
    return datos.huchaPrincipalId ? fijarPrincipal(siguiente, datos.huchaPrincipalId) : siguiente;
  });
}

/** Borra todo lo marcado como dato de prueba. */
export function borrarDatosDemo(): { movimientos: number; cuentas: number } {
  const base = instantanea();
  const movimientos = base.movimientos.filter((movimiento) => movimiento.esDemo).length;
  const cuentas = base.cuentas.filter((cuenta) => cuenta.esDemo).length;

  actualizar((base) => ({
    ...base,
    movimientos: base.movimientos.filter((movimiento) => !movimiento.esDemo),
    cuentas: base.cuentas.filter((cuenta) => !cuenta.esDemo),
    huchas: base.huchas.filter((hucha) => !hucha.esDemo),
    recurrentes: base.recurrentes.filter((recurrente) => !recurrente.esDemo),
    objetivos: base.objetivos.filter((objetivo) => !objetivo.esDemo),
  }));

  return { movimientos, cuentas };
}

// ---------- Gasto en 1 toque ----------

export type DatosAcceso = Omit<AccesoRapido, 'id' | 'orden'>;

/** Apunta de golpe uno de los gastos habituales. */
export function usarAccesoRapido(
  accesoId: string,
): { ok: true; categoriaId: string | null; importe: number; redondeo: number } | { ok: false; error: string } {
  const base = instantanea();
  const acceso = base.accesosRapidos.find((a) => a.id === accesoId);
  if (!acceso) return { ok: false, error: 'Ese botón ya no existe' };

  const cuenta = cuentaDePagos(base);
  if (!cuenta) return { ok: false, error: 'Crea una cuenta antes de apuntar gastos' };

  const salida = registrarGastoRapido({
    comercio: acceso.nombre,
    importe: acceso.importe,
    cuentaId: cuenta.id,
  });

  // El botón manda sobre las reglas: si trae categoría, esa se queda.
  if (acceso.categoriaId) {
    actualizar((actual) => ({
      ...actual,
      movimientos: actual.movimientos.map((movimiento) =>
        movimiento.id === salida.movimientoId
          ? { ...movimiento, categoriaId: acceso.categoriaId }
          : movimiento,
      ),
    }));
  }

  return {
    ok: true,
    categoriaId: acceso.categoriaId ?? salida.categoriaId,
    importe: acceso.importe,
    redondeo: salida.redondeo,
  };
}

export function crearAccesoRapido(datos: DatosAcceso): void {
  actualizar((base) => ({
    ...base,
    accesosRapidos: [
      ...base.accesosRapidos,
      { ...datos, id: nuevoId(), orden: base.accesosRapidos.length },
    ],
  }));
}

export function editarAccesoRapido(id: string, datos: DatosAcceso): void {
  actualizar((base) => ({
    ...base,
    accesosRapidos: base.accesosRapidos.map((acceso) =>
      acceso.id === id ? { ...acceso, ...datos } : acceso,
    ),
  }));
}

export function borrarAccesoRapido(id: string): void {
  actualizar((base) => ({
    ...base,
    accesosRapidos: base.accesosRapidos.filter((acceso) => acceso.id !== id),
  }));
}
