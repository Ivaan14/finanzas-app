import 'server-only';

import type { Categoria } from '@prisma/client';

import { prisma } from '@/lib/prisma';
import { normalizarTexto } from '@/lib/texto';

export const NOMBRE_SIN_CATEGORIA = 'Sin categoría';

export async function listarCategorias(): Promise<Categoria[]> {
  return prisma.categoria.findMany({ orderBy: [{ orden: 'asc' }, { nombre: 'asc' }] });
}

/** Devuelve (creando si hace falta) la categoria comodin. */
export async function categoriaSinCategoria(): Promise<Categoria> {
  const existente = await prisma.categoria.findFirst({ where: { esSinCategoria: true } });
  if (existente) return existente;

  return prisma.categoria.upsert({
    where: { nombreNorm: normalizarTexto(NOMBRE_SIN_CATEGORIA) },
    update: { esSinCategoria: true },
    create: {
      nombre: NOMBRE_SIN_CATEGORIA,
      nombreNorm: normalizarTexto(NOMBRE_SIN_CATEGORIA),
      tipo: 'GASTO',
      icono: 'HelpCircle',
      color: '#94a3b8',
      esSinCategoria: true,
      orden: 999,
    },
  });
}
