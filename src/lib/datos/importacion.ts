import 'server-only';

import type { Prisma } from '@prisma/client';

import { hashMovimiento } from '@/lib/datos/movimientos';
import { categorizarPorReglas } from '@/lib/datos/reglas';
import { parsearImporte } from '@/lib/dinero';
import { desdeValorInputFecha } from '@/lib/fechas';
import { prisma } from '@/lib/prisma';
import { normalizarComercio } from '@/lib/texto';

export type FilaPrevia = {
  indice: number;
  fecha: string;
  fechaIso: string | null;
  concepto: string;
  importe: string;
  importeCrudo: string;
  tipo: 'GASTO' | 'INGRESO';
  categoria: string | null;
  categoriaId: string | null;
  duplicado: boolean;
  error: string | null;
};

export type Previsualizacion = {
  filas: FilaPrevia[];
  validas: number;
  duplicadas: number;
  conError: number;
};

/**
 * Convierte las filas del CSV en movimientos listos para guardar, marcando
 * errores y duplicados (misma fecha, mismo importe y mismo concepto).
 */
export async function previsualizar(
  filas: string[][],
  columnas: { fecha: number; concepto: number; importe: number },
  opciones: { invertirSigno?: boolean } = {},
): Promise<Previsualizacion> {
  const resultado: FilaPrevia[] = [];

  for (const [indice, fila] of filas.entries()) {
    const textoFecha = fila[columnas.fecha]?.trim() ?? '';
    const concepto = fila[columnas.concepto]?.trim() ?? '';
    const textoImporte = fila[columnas.importe]?.trim() ?? '';

    const fecha = desdeValorInputFecha(textoFecha);
    const importe = parsearImporte(textoImporte);

    const base = {
      indice,
      fecha: textoFecha,
      concepto,
      importeCrudo: textoImporte,
    };

    if (!fecha) {
      resultado.push({
        ...base,
        fechaIso: null,
        importe: '',
        tipo: 'GASTO',
        categoria: null,
        categoriaId: null,
        duplicado: false,
        error: 'Fecha no válida',
      });
      continue;
    }

    if (!importe || importe.lessThanOrEqualTo(0)) {
      resultado.push({
        ...base,
        fechaIso: fecha.toISOString(),
        importe: '',
        tipo: 'GASTO',
        categoria: null,
        categoriaId: null,
        duplicado: false,
        error: 'Importe no válido',
      });
      continue;
    }

    if (concepto.length === 0) {
      resultado.push({
        ...base,
        fechaIso: fecha.toISOString(),
        importe: importe.toFixed(2),
        tipo: 'GASTO',
        categoria: null,
        categoriaId: null,
        duplicado: false,
        error: 'Falta el concepto',
      });
      continue;
    }

    // El signo original decide si es ingreso o gasto.
    const negativo = /^\s*-/.test(textoImporte) || /\(.*\)/.test(textoImporte);
    const esIngreso = opciones.invertirSigno ? negativo : !negativo;

    const hash = hashMovimiento(fecha, importe, concepto);
    const duplicado =
      (await prisma.movimiento.count({ where: { hashDedupe: hash } })) > 0;

    const coincidencia = esIngreso ? null : await categorizarPorReglas(concepto);

    resultado.push({
      ...base,
      fechaIso: fecha.toISOString(),
      importe: importe.toFixed(2),
      tipo: esIngreso ? 'INGRESO' : 'GASTO',
      categoria: coincidencia?.categoriaNombre ?? null,
      categoriaId: coincidencia?.categoriaId ?? null,
      duplicado,
      error: null,
    });
  }

  return {
    filas: resultado,
    validas: resultado.filter((f) => !f.error && !f.duplicado).length,
    duplicadas: resultado.filter((f) => f.duplicado).length,
    conError: resultado.filter((f) => f.error).length,
  };
}

export type FilaImportable = {
  fechaIso: string;
  concepto: string;
  importe: string;
  tipo: 'GASTO' | 'INGRESO';
  categoriaId: string | null;
};

/** Inserta las filas aceptadas. Devuelve cuántas ha guardado. */
export async function guardarImportacion(
  filas: FilaImportable[],
  cuentaId: string,
): Promise<number> {
  if (filas.length === 0) return 0;

  const datos: Prisma.MovimientoCreateManyInput[] = filas.map((fila) => {
    const fecha = new Date(fila.fechaIso);
    return {
      fecha,
      importe: fila.importe,
      tipo: fila.tipo,
      concepto: fila.concepto,
      comercioNorm: normalizarComercio(fila.concepto) || null,
      origen: 'CSV',
      cuentaId,
      categoriaId: fila.categoriaId,
      hashDedupe: hashMovimiento(fecha, fila.importe, fila.concepto),
    };
  });

  const resultado = await prisma.movimiento.createMany({ data: datos });
  return resultado.count;
}
