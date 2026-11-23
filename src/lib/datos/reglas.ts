import type { Categoria } from '@prisma/client';

import { prisma } from '@/lib/prisma';
import { normalizarComercio, normalizarTexto } from '@/lib/texto';

/** Categorias que la app crea de salida. */
export const CATEGORIAS_BASE: {
  nombre: string;
  tipo: 'GASTO' | 'INGRESO';
  icono: string;
  color: string;
  orden: number;
  esSinCategoria?: boolean;
}[] = [
  { nombre: 'Supermercado', tipo: 'GASTO', icono: 'ShoppingCart', color: '#0284c7', orden: 1 },
  { nombre: 'Transporte', tipo: 'GASTO', icono: 'Bus', color: '#c97a07', orden: 2 },
  { nombre: 'Suscripciones', tipo: 'GASTO', icono: 'Smartphone', color: '#7c3aed', orden: 3 },
  { nombre: 'Ocio', tipo: 'GASTO', icono: 'Popcorn', color: '#0d9488', orden: 4 },
  { nombre: 'Vivienda', tipo: 'GASTO', icono: 'Home', color: '#d6455c', orden: 5 },
  { nombre: 'Suministros', tipo: 'GASTO', icono: 'Lightbulb', color: '#65a30d', orden: 6 },
  { nombre: 'Salud', tipo: 'GASTO', icono: 'HeartPulse', color: '#db2777', orden: 7 },
  { nombre: 'Ropa', tipo: 'GASTO', icono: 'Shirt', color: '#0284c7', orden: 8 },
  { nombre: 'Formación', tipo: 'GASTO', icono: 'GraduationCap', color: '#c97a07', orden: 9 },
  { nombre: 'Nómina', tipo: 'INGRESO', icono: 'HandCoins', color: '#0d9488', orden: 10 },
  { nombre: 'Otros ingresos', tipo: 'INGRESO', icono: 'Gift', color: '#65a30d', orden: 11 },
  {
    nombre: 'Sin categoría',
    tipo: 'GASTO',
    icono: 'HelpCircle',
    color: '#94a3b8',
    orden: 999,
    esSinCategoria: true,
  },
];

/** Palabra clave -> categoria. Prioridad menor = gana antes. */
export const REGLAS_BASE: { categoria: string; palabras: string[]; prioridad: number }[] = [
  {
    categoria: 'Supermercado',
    palabras: ['Mercadona', 'Carrefour', 'Lidl', 'Dia', 'Aldi', 'Alcampo'],
    prioridad: 10,
  },
  {
    categoria: 'Transporte',
    palabras: ['Repsol', 'Cepsa', 'Uber', 'Cabify', 'Renfe', 'Metro', 'EMT'],
    prioridad: 10,
  },
  {
    categoria: 'Suscripciones',
    palabras: ['Netflix', 'Spotify', 'HBO', 'Disney', 'Amazon Prime', 'iCloud'],
    prioridad: 10,
  },
  {
    categoria: 'Ocio',
    palabras: ['Restaurante', 'Bar', 'Cafetería', 'Burger', 'Telepizza'],
    prioridad: 20,
  },
];

/** Crea las categorias base que falten y devuelve todas por nombre normalizado. */
export async function asegurarCategoriasBase(): Promise<Map<string, Categoria>> {
  for (const base of CATEGORIAS_BASE) {
    const nombreNorm = normalizarTexto(base.nombre);
    await prisma.categoria.upsert({
      where: { nombreNorm },
      update: {},
      create: {
        nombre: base.nombre,
        nombreNorm,
        tipo: base.tipo,
        icono: base.icono,
        color: base.color,
        orden: base.orden,
        esSinCategoria: base.esSinCategoria ?? false,
      },
    });
  }

  const categorias = await prisma.categoria.findMany();
  return new Map(categorias.map((c) => [c.nombreNorm, c]));
}

/** Crea las reglas por defecto que falten. Devuelve cuantas ha añadido. */
export async function asegurarReglasBase(): Promise<number> {
  const categorias = await asegurarCategoriasBase();
  let creadas = 0;

  for (const grupo of REGLAS_BASE) {
    const categoria = categorias.get(normalizarTexto(grupo.categoria));
    if (!categoria) continue;

    for (const palabra of grupo.palabras) {
      const palabraClaveNorm = normalizarTexto(palabra);
      const existente = await prisma.reglaCategoria.findUnique({
        where: {
          palabraClaveNorm_categoriaId: { palabraClaveNorm, categoriaId: categoria.id },
        },
      });
      if (existente) continue;

      await prisma.reglaCategoria.create({
        data: {
          palabraClave: palabra,
          palabraClaveNorm,
          prioridad: grupo.prioridad,
          categoriaId: categoria.id,
        },
      });
      creadas++;
    }
  }

  return creadas;
}

export type Coincidencia = {
  categoriaId: string;
  categoriaNombre: string;
  palabraClave: string;
} | null;

/**
 * Busca la primera regla activa cuya palabra clave aparezca en el texto,
 * sin distinguir mayusculas ni tildes. Devuelve null si no hay ninguna.
 */
export async function categorizarPorReglas(texto: string): Promise<Coincidencia> {
  const reglas = await prisma.reglaCategoria.findMany({
    where: { activa: true },
    orderBy: [{ prioridad: 'asc' }, { palabraClaveNorm: 'asc' }],
    include: { categoria: { select: { id: true, nombre: true } } },
  });

  const plano = normalizarTexto(texto);
  const comercio = normalizarComercio(texto);

  for (const regla of reglas) {
    if (regla.palabraClaveNorm.length === 0) continue;
    if (plano.includes(regla.palabraClaveNorm) || comercio.includes(regla.palabraClaveNorm)) {
      return {
        categoriaId: regla.categoria.id,
        categoriaNombre: regla.categoria.nombre,
        palabraClave: regla.palabraClave,
      };
    }
  }

  return null;
}
