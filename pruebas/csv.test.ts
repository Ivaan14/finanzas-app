import { describe, expect, it } from 'vitest';

import { adivinarColumnas, detectarSeparador, parsearCsv } from '@/lib/csv';

describe('detectarSeparador', () => {
  it('reconoce el punto y coma de los bancos españoles', () => {
    expect(detectarSeparador('Fecha;Concepto;Importe\n01/06/2026;Mercadona;-42,15')).toBe(';');
  });

  it('reconoce la coma', () => {
    expect(detectarSeparador('Date,Description,Amount\n2026-06-01,Store,-42.15')).toBe(',');
  });

  it('no cuenta los separadores que van entre comillas', () => {
    expect(detectarSeparador('a;b;c\n"uno, dos";tres;cuatro')).toBe(';');
  });
});

describe('parsearCsv', () => {
  it('parte las filas y las columnas', () => {
    const filas = parsearCsv('Fecha;Concepto\n01/06/2026;Mercadona', ';');
    expect(filas).toEqual([
      ['Fecha', 'Concepto'],
      ['01/06/2026', 'Mercadona'],
    ]);
  });

  it('respeta las comas dentro de comillas', () => {
    const filas = parsearCsv('a,b\n"uno, dos",tres', ',');
    expect(filas[1]).toEqual(['uno, dos', 'tres']);
  });

  it('entiende las comillas escapadas', () => {
    const filas = parsearCsv('a\n"dice ""hola"""', ',');
    expect(filas[1]?.[0]).toBe('dice "hola"');
  });

  it('se come el BOM que pone Excel', () => {
    const filas = parsearCsv('﻿Fecha;Concepto', ';');
    expect(filas[0]?.[0]).toBe('Fecha');
  });

  it('descarta las líneas en blanco', () => {
    expect(parsearCsv('a;b\n\n\nc;d', ';')).toHaveLength(2);
  });
});

describe('adivinarColumnas', () => {
  it('encuentra las columnas por su título', () => {
    expect(adivinarColumnas(['Fecha valor', 'Concepto', 'Importe', 'Saldo'])).toEqual({
      fecha: 0,
      concepto: 1,
      importe: 2,
    });
  });

  it('entiende títulos sin tildes y en inglés', () => {
    expect(adivinarColumnas(['Date', 'Description', 'Amount'])).toEqual({
      fecha: 0,
      concepto: 1,
      importe: 2,
    });
  });

  it('cae en las tres primeras si no reconoce nada', () => {
    expect(adivinarColumnas(['uno', 'dos', 'tres'])).toEqual({ fecha: 0, concepto: 1, importe: 2 });
  });
});
