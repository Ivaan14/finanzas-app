/** Constructores de datos para las pruebas: una base mínima y creíble. */

import { BASE_VACIA } from '@/lib/almacen/base';
import type {
  BaseDatos,
  Categoria,
  Cuenta,
  GastoRecurrente,
  Hucha,
  Movimiento,
  Presupuesto,
} from '@/lib/almacen/tipos';

let contador = 0;
export function id(prefijo = 'x'): string {
  contador += 1;
  return `${prefijo}${contador}`;
}

export function cuenta(parcial: Partial<Cuenta> = {}): Cuenta {
  return {
    id: id('cuenta'),
    nombre: 'Cuenta nómina',
    tipo: 'CORRIENTE',
    saldoInicial: 0,
    color: '#0284c7',
    activa: true,
    orden: 0,
    esDemo: false,
    creadaEn: '2026-01-01T00:00:00.000Z',
    ...parcial,
  };
}

export function categoria(parcial: Partial<Categoria> = {}): Categoria {
  return {
    id: id('cat'),
    nombre: 'Supermercado',
    nombreNorm: 'supermercado',
    tipo: 'GASTO',
    icono: 'ShoppingCart',
    color: '#0284c7',
    esSinCategoria: false,
    orden: 1,
    ...parcial,
  };
}

export function movimiento(parcial: Partial<Movimiento> = {}): Movimiento {
  return {
    id: id('mov'),
    fecha: '2026-06-15T10:00:00.000Z',
    importe: 1000,
    tipo: 'GASTO',
    concepto: 'Mercadona',
    comercioNorm: 'mercadona',
    notas: null,
    origen: 'MANUAL',
    esDemo: false,
    cuentaId: 'cuenta1',
    cuentaDestinoId: null,
    categoriaId: null,
    huchaId: null,
    hashDedupe: null,
    creadoEn: '2026-06-15T10:00:00.000Z',
    ...parcial,
  };
}

export function recurrente(parcial: Partial<GastoRecurrente> = {}): GastoRecurrente {
  return {
    id: id('rec'),
    nombre: 'Alquiler',
    importe: 65000,
    diaDelMes: 1,
    tipo: 'GASTO',
    activo: true,
    esDemo: false,
    cuentaId: 'cuenta1',
    categoriaId: null,
    ...parcial,
  };
}

export function hucha(parcial: Partial<Hucha> = {}): Hucha {
  return {
    id: id('hucha'),
    nombre: 'Colchón',
    importeMeta: 300000,
    fechaObjetivo: null,
    esPrincipal: false,
    color: '#0d9488',
    archivada: false,
    esDemo: false,
    cuentaId: null,
    creadaEn: '2026-01-01T00:00:00.000Z',
    ...parcial,
  };
}

export function presupuesto(parcial: Partial<Presupuesto> = {}): Presupuesto {
  return {
    id: id('pre'),
    categoriaId: 'cat1',
    importeMensual: 30000,
    activo: true,
    ...parcial,
  };
}

export function base(parcial: Partial<BaseDatos> = {}): BaseDatos {
  return { ...BASE_VACIA, ...parcial };
}

/** Fecha en Madrid a mediodía, para que el día no baile con el horario. */
export function dia(anio: number, mes: number, diaDelMes: number): Date {
  return new Date(Date.UTC(anio, mes - 1, diaDelMes, 11, 0, 0));
}

export function iso(anio: number, mes: number, diaDelMes: number): string {
  return dia(anio, mes, diaDelMes).toISOString();
}
