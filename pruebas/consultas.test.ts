import { describe, expect, it } from 'vitest';

import { gastoSinPresupuesto, tasaAhorroPresentable } from '@/lib/almacen/consultas';

import { base, categoria, dia, iso, movimiento, presupuesto } from './ayudas';

describe('tasa de ahorro presentable', () => {
  const conDatos = base({
    movimientos: [
      // Mayo cerrado: 1000 € de ingresos, 800 € de gastos -> 20 %
      movimiento({ tipo: 'INGRESO', importe: 100000, fecha: iso(2026, 5, 1) }),
      movimiento({ importe: 80000, fecha: iso(2026, 5, 15) }),
      // Junio recién empezado: la nómina dentro y casi nada gastado
      movimiento({ tipo: 'INGRESO', importe: 100000, fecha: iso(2026, 6, 1) }),
      movimiento({ importe: 2000, fecha: iso(2026, 6, 1) }),
    ],
  });

  it('a principio de mes enseña el mes anterior, ya cerrado', () => {
    const tasa = tasaAhorroPresentable(conDatos, dia(2026, 6, 2));
    expect(tasa.enCurso).toBe(false);
    expect(tasa.mes).toEqual({ anio: 2026, mes: 5 });
    expect(tasa.valor).toBeCloseTo(0.2, 5);
  });

  it('a partir del día 10 ya enseña el mes en curso', () => {
    const tasa = tasaAhorroPresentable(conDatos, dia(2026, 6, 10));
    expect(tasa.enCurso).toBe(true);
    expect(tasa.mes).toEqual({ anio: 2026, mes: 6 });
  });

  it('si del mes pasado no hay nada, tira del actual', () => {
    const soloJunio = base({
      movimientos: [movimiento({ tipo: 'INGRESO', importe: 100000, fecha: iso(2026, 6, 1) })],
    });
    expect(tasaAhorroPresentable(soloJunio, dia(2026, 6, 2)).enCurso).toBe(true);
  });

  it('en enero mira a diciembre del año anterior', () => {
    const cruzado = base({
      movimientos: [
        movimiento({ tipo: 'INGRESO', importe: 100000, fecha: iso(2025, 12, 1) }),
        movimiento({ importe: 50000, fecha: iso(2025, 12, 10) }),
      ],
    });
    expect(tasaAhorroPresentable(cruzado, dia(2026, 1, 3)).mes).toEqual({ anio: 2025, mes: 12 });
  });
});

describe('gasto en categorías sin presupuesto', () => {
  it('suma lo que queda fuera de los presupuestos', () => {
    const conPresupuesto = categoria({ id: 'c1', nombre: 'Supermercado' });
    const sin = categoria({ id: 'c2', nombre: 'Vivienda', nombreNorm: 'vivienda' });

    const resultado = gastoSinPresupuesto(
      base({
        categorias: [conPresupuesto, sin],
        presupuestos: [presupuesto({ categoriaId: 'c1', importeMensual: 30000 })],
        movimientos: [
          movimiento({ categoriaId: 'c1', importe: 10000, fecha: iso(2026, 6, 3) }),
          movimiento({ categoriaId: 'c2', importe: 65000, fecha: iso(2026, 6, 1) }),
          movimiento({ categoriaId: null, importe: 1500, fecha: iso(2026, 6, 5) }),
        ],
      }),
      dia(2026, 6, 15),
    );

    expect(resultado).toBe(66500);
  });

  it('da cero cuando todo está presupuestado', () => {
    const resultado = gastoSinPresupuesto(
      base({
        categorias: [categoria({ id: 'c1' })],
        presupuestos: [presupuesto({ categoriaId: 'c1' })],
        movimientos: [movimiento({ categoriaId: 'c1', importe: 10000, fecha: iso(2026, 6, 3) })],
      }),
      dia(2026, 6, 15),
    );
    expect(resultado).toBe(0);
  });
});
