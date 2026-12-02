import { describe, expect, it } from 'vitest';

import { detectarGastosHormiga, detectarSuscripciones } from '@/lib/motor/patrones';

import { base, categoria, dia, iso, movimiento, recurrente } from './ayudas';

const AJUSTES = { umbralHormiga: 1000, minRepeticionesHormiga: 4 };

describe('gastos hormiga', () => {
  it('agrupa compras pequeñas y repetidas del mismo comercio', () => {
    const cafes = [3, 6, 9, 12, 15].map((d) =>
      movimiento({ concepto: 'Cafetería Central', comercioNorm: 'cafeteria central', importe: 170, fecha: iso(2026, 6, d) }),
    );

    const [hormiga] = detectarGastosHormiga(
      base({ movimientos: cafes, ajustes: { ...base().ajustes, ...AJUSTES } }),
      dia(2026, 6, 20),
    );

    expect(hormiga?.comercio).toBe('Cafeteria Central');
    expect(hormiga?.veces).toBe(5);
    expect(hormiga?.total).toBe(850);
    expect(hormiga?.media).toBe(170);
    // 8,50 € en 30 días -> 103,42 € al año
    expect(hormiga?.impactoAnual).toBe(10342);
  });

  it('no cuenta lo que pasa menos veces del mínimo', () => {
    const pocos = [3, 6, 9].map((d) =>
      movimiento({ comercioNorm: 'bar manolo', importe: 200, fecha: iso(2026, 6, d) }),
    );
    expect(
      detectarGastosHormiga(base({ movimientos: pocos, ajustes: { ...base().ajustes, ...AJUSTES } }), dia(2026, 6, 20)),
    ).toHaveLength(0);
  });

  it('no cuenta lo que supera el umbral', () => {
    const caros = [3, 6, 9, 12].map((d) =>
      movimiento({ comercioNorm: 'restaurante', importe: 2500, fecha: iso(2026, 6, d) }),
    );
    expect(
      detectarGastosHormiga(base({ movimientos: caros, ajustes: { ...base().ajustes, ...AJUSTES } }), dia(2026, 6, 20)),
    ).toHaveLength(0);
  });

  it('solo mira los últimos 30 días', () => {
    const viejos = [1, 2, 3, 4].map((d) =>
      movimiento({ comercioNorm: 'cafeteria', importe: 170, fecha: iso(2026, 1, d) }),
    );
    expect(
      detectarGastosHormiga(base({ movimientos: viejos, ajustes: { ...base().ajustes, ...AJUSTES } }), dia(2026, 6, 20)),
    ).toHaveLength(0);
  });
});

describe('suscripciones', () => {
  it('detecta el mismo cobro en meses seguidos', () => {
    const netflix = [4, 5, 6].map((mes) =>
      movimiento({ concepto: 'Netflix', comercioNorm: 'netflix', importe: 1299, fecha: iso(2026, mes, 7) }),
    );

    const [suscripcion] = detectarSuscripciones(base({ movimientos: netflix }), dia(2026, 6, 20));

    expect(suscripcion?.comercio).toBe('Netflix');
    expect(suscripcion?.mesesSeguidos).toBe(3);
    expect(suscripcion?.importe).toBe(1299);
    expect(suscripcion?.impactoAnual).toBe(15588);
  });

  it('tolera una subida de precio de hasta el 5 %', () => {
    const movimientos = [
      movimiento({ comercioNorm: 'spotify', importe: 1099, fecha: iso(2026, 5, 12) }),
      movimiento({ comercioNorm: 'spotify', importe: 1129, fecha: iso(2026, 6, 12) }),
    ];
    expect(detectarSuscripciones(base({ movimientos }), dia(2026, 6, 20))).toHaveLength(1);
  });

  it('no confunde el supermercado con una suscripción', () => {
    // Nueve compras al mes con importes variados: es una compra habitual.
    const compras = [];
    for (const mes of [5, 6]) {
      for (const d of [2, 5, 8, 11, 14, 17, 20, 23, 26]) {
        compras.push(
          movimiento({ comercioNorm: 'mercadona', importe: 4000 + d, fecha: iso(2026, mes, d) }),
        );
      }
    }
    expect(detectarSuscripciones(base({ movimientos: compras }), dia(2026, 6, 27))).toHaveLength(0);
  });

  it('necesita al menos dos meses seguidos', () => {
    const uno = [movimiento({ comercioNorm: 'hbo', importe: 999, fecha: iso(2026, 6, 3) })];
    expect(detectarSuscripciones(base({ movimientos: uno }), dia(2026, 6, 20))).toHaveLength(0);
  });
});

describe('recibos frente a suscripciones', () => {
  it('el alquiler es un recibo, no una suscripción', () => {
    const vivienda = categoria({ id: 'cv', nombre: 'Vivienda', nombreNorm: 'vivienda' });
    const alquiler = [4, 5, 6].map((mes) =>
      movimiento({
        concepto: 'Alquiler',
        comercioNorm: 'alquiler',
        importe: 65000,
        categoriaId: 'cv',
        fecha: iso(2026, mes, 1),
      }),
    );

    const [fila] = detectarSuscripciones(
      base({ categorias: [vivienda], movimientos: alquiler }),
      dia(2026, 6, 20),
    );

    expect(fila?.esRecibo).toBe(true);
  });

  it('Netflix sigue siendo una suscripción', () => {
    const ocio = categoria({ id: 'co', nombre: 'Suscripciones', nombreNorm: 'suscripciones' });
    const netflix = [4, 5, 6].map((mes) =>
      movimiento({
        concepto: 'Netflix',
        comercioNorm: 'netflix',
        importe: 1299,
        categoriaId: 'co',
        fecha: iso(2026, mes, 7),
      }),
    );

    const [fila] = detectarSuscripciones(
      base({ categorias: [ocio], movimientos: netflix }),
      dia(2026, 6, 20),
    );

    expect(fila?.esRecibo).toBe(false);
  });

  it('lo que ya has declarado como recurrente cuenta como recibo', () => {
    const gimnasio = [4, 5, 6].map((mes) =>
      movimiento({ concepto: 'Gimnasio', comercioNorm: 'gimnasio', importe: 3200, fecha: iso(2026, mes, 5) }),
    );

    const [fila] = detectarSuscripciones(
      base({
        movimientos: gimnasio,
        recurrentes: [recurrente({ nombre: 'Gimnasio', importe: 3200, diaDelMes: 5 })],
      }),
      dia(2026, 6, 20),
    );

    expect(fila?.esRecibo).toBe(true);
  });
});
