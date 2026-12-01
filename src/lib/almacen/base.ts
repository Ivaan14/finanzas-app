import { normalizarTexto } from '@/lib/texto';

import {
  AJUSTES_POR_DEFECTO,
  VERSION_DATOS,
  type AccesoRapido,
  type BaseDatos,
  type Categoria,
  type ReglaCategoria,
} from './tipos';

/** Categorias que trae la app de salida. */
const CATEGORIAS: Omit<Categoria, 'id' | 'nombreNorm'>[] = [
  { nombre: 'Supermercado', tipo: 'GASTO', icono: 'ShoppingCart', color: '#0284c7', esSinCategoria: false, orden: 1 },
  { nombre: 'Transporte', tipo: 'GASTO', icono: 'Bus', color: '#c97a07', esSinCategoria: false, orden: 2 },
  { nombre: 'Suscripciones', tipo: 'GASTO', icono: 'Smartphone', color: '#7c3aed', esSinCategoria: false, orden: 3 },
  { nombre: 'Ocio', tipo: 'GASTO', icono: 'Popcorn', color: '#0d9488', esSinCategoria: false, orden: 4 },
  { nombre: 'Vivienda', tipo: 'GASTO', icono: 'Home', color: '#d6455c', esSinCategoria: false, orden: 5 },
  { nombre: 'Suministros', tipo: 'GASTO', icono: 'Lightbulb', color: '#65a30d', esSinCategoria: false, orden: 6 },
  { nombre: 'Salud', tipo: 'GASTO', icono: 'HeartPulse', color: '#db2777', esSinCategoria: false, orden: 7 },
  { nombre: 'Ropa', tipo: 'GASTO', icono: 'Shirt', color: '#0284c7', esSinCategoria: false, orden: 8 },
  { nombre: 'Formación', tipo: 'GASTO', icono: 'GraduationCap', color: '#c97a07', esSinCategoria: false, orden: 9 },
  { nombre: 'Nómina', tipo: 'INGRESO', icono: 'HandCoins', color: '#0d9488', esSinCategoria: false, orden: 10 },
  { nombre: 'Otros ingresos', tipo: 'INGRESO', icono: 'Gift', color: '#65a30d', esSinCategoria: false, orden: 11 },
  { nombre: 'Sin categoría', tipo: 'GASTO', icono: 'HelpCircle', color: '#64748b', esSinCategoria: true, orden: 999 },
];

/** Palabra clave -> categoria. Prioridad menor = gana antes. */
const REGLAS: { categoria: string; palabras: string[]; prioridad: number }[] = [
  { categoria: 'Supermercado', palabras: ['Mercadona', 'Carrefour', 'Lidl', 'Dia', 'Aldi', 'Alcampo'], prioridad: 10 },
  { categoria: 'Transporte', palabras: ['Repsol', 'Cepsa', 'Uber', 'Cabify', 'Renfe', 'Metro', 'EMT'], prioridad: 10 },
  { categoria: 'Suscripciones', palabras: ['Netflix', 'Spotify', 'HBO', 'Disney', 'Amazon Prime', 'iCloud'], prioridad: 10 },
  { categoria: 'Ocio', palabras: ['Restaurante', 'Bar', 'Cafetería', 'Burger', 'Telepizza'], prioridad: 20 },
];

/** Identificador corto y unico, sin dependencias. */
export function nuevoId(): string {
  const aleatorio = Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}${aleatorio}`;
}

export function categoriasPorDefecto(): Categoria[] {
  return CATEGORIAS.map((categoria) => ({
    ...categoria,
    id: nuevoId(),
    nombreNorm: normalizarTexto(categoria.nombre),
  }));
}

export function reglasPorDefecto(categorias: Categoria[]): ReglaCategoria[] {
  const porNombre = new Map(categorias.map((c) => [c.nombreNorm, c]));
  const reglas: ReglaCategoria[] = [];

  for (const grupo of REGLAS) {
    const categoria = porNombre.get(normalizarTexto(grupo.categoria));
    if (!categoria) continue;
    for (const palabra of grupo.palabras) {
      reglas.push({
        id: nuevoId(),
        palabraClave: palabra,
        palabraClaveNorm: normalizarTexto(palabra),
        prioridad: grupo.prioridad,
        activa: true,
        categoriaId: categoria.id,
      });
    }
  }

  return reglas;
}

/** Gastos de todos los dias, para apuntarlos de un toque. */
const ACCESOS_RAPIDOS: { emoji: string; nombre: string; euros: number; categoria: string }[] = [
  { emoji: '☕', nombre: 'Café', euros: 1.6, categoria: 'Ocio' },
  { emoji: '🍽️', nombre: 'Menú del día', euros: 13, categoria: 'Ocio' },
  { emoji: '🛒', nombre: 'Compra', euros: 35, categoria: 'Supermercado' },
  { emoji: '⛽', nombre: 'Gasolina', euros: 45, categoria: 'Transporte' },
  { emoji: '🚇', nombre: 'Metro / bus', euros: 1.5, categoria: 'Transporte' },
];

export function accesosRapidosPorDefecto(categorias: Categoria[]): AccesoRapido[] {
  const porNombre = new Map(categorias.map((c) => [c.nombreNorm, c]));
  return ACCESOS_RAPIDOS.map((acceso, indice) => ({
    id: nuevoId(),
    emoji: acceso.emoji,
    nombre: acceso.nombre,
    importe: Math.round(acceso.euros * 100),
    categoriaId: porNombre.get(normalizarTexto(acceso.categoria))?.id ?? null,
    orden: indice,
  }));
}

/** Base recien estrenada: categorias y reglas, nada mas. */
export function baseInicial(): BaseDatos {
  const categorias = categoriasPorDefecto();
  return {
    version: VERSION_DATOS,
    cuentas: [],
    categorias,
    movimientos: [],
    reglas: reglasPorDefecto(categorias),
    accesosRapidos: accesosRapidosPorDefecto(categorias),
    presupuestos: [],
    recurrentes: [],
    huchas: [],
    objetivos: [],
    ajustes: { ...AJUSTES_POR_DEFECTO },
    actualizadoEn: new Date().toISOString(),
  };
}

/** Base vacia de verdad: la que se usa antes de leer el navegador. */
export const BASE_VACIA: BaseDatos = {
  version: VERSION_DATOS,
  cuentas: [],
  categorias: [],
  movimientos: [],
  reglas: [],
  presupuestos: [],
  recurrentes: [],
  huchas: [],
  objetivos: [],
  accesosRapidos: [],
  ajustes: { ...AJUSTES_POR_DEFECTO },
  actualizadoEn: '',
};
