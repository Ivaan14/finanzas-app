import { describe, expect, it } from 'vitest';

import { calcularRacha, gastoPorDia, proyectarMes, topComercios } from '@/lib/motor/tendencia';

import { base, dia, iso, movimiento, recurrente } from './ayudas';

describe('proyección del mes', () => {
  it('no se fía con menos de tres días de datos', () => {
    const resultado = proyectarMes(
      base({ movimientos: [movimiento({ importe: 65000, fecha: iso(2026, 6, 1) })] }),
      dia(2026, 6, 2),
    );
    expect(resultado.fiable).toBe(false);
  });

  it('no extrapola los recibos fijos como gasto diario', () => {
    // El alquiler se paga una vez. Si se extrapolara, saldrían miles de euros.
    const resultado = proyectarMes(
      base({
        recurrentes: [recurrente({ nombre: 'Alquiler', importe: 65000, diaDelMes: 1 })],
        movimientos: [
          movimiento({ concepto: 'Alquiler', importe: 65000, fecha: iso(2026, 6, 1) }),
          movimiento({ concepto: 'Mercadona', importe: 2000, fecha: iso(2026, 6, 2) }),
          movimiento({ concepto: 'Mercadona', importe: 2000, fecha: iso(2026, 6, 3) }),
          movimiento({ concepto: 'Mercadona', importe: 2000, fecha: iso(2026, 6, 4) }),
        ],
      }),
      dia(2026, 6, 4),
    );

    // 60 € variables en 4 días = 15 €/día; quedan 26 días
    expect(resultado.ritmoDiario).toBe(1500);
    expect(resultado.estimado).toBe(71000 + 1500 * 26);
    expect(resultado.estimado).toBeLessThan(120000);
  });

  it('suma los recibos que aún no han pasado', () => {
    const resultado = proyectarMes(
      base({
        recurrentes: [recurrente({ nombre: 'Netflix', importe: 1299, diaDelMes: 20 })],
        movimientos: [movimiento({ importe: 1000, fecha: iso(2026, 6, 3) })],
      }),
      dia(2026, 6, 5),
    );

    expect(resultado.fijosPendientes).toBe(1299);
  });

  it('avisa cuando el ritmo supera los ingresos del mes', () => {
    const resultado = proyectarMes(
      base({
        movimientos: [
          movimiento({ tipo: 'INGRESO', importe: 100000, fecha: iso(2026, 6, 1) }),
          movimiento({ importe: 20000, fecha: iso(2026, 6, 2) }),
          movimiento({ importe: 20000, fecha: iso(2026, 6, 3) }),
          movimiento({ importe: 20000, fecha: iso(2026, 6, 4) }),
          movimiento({ importe: 20000, fecha: iso(2026, 6, 5) }),
        ],
      }),
      dia(2026, 6, 5),
    );

    expect(resultado.ingresos).toBe(100000);
    expect(resultado.gastaMasDeLoQueEntra).toBe(true);
  });

  it('la horquilla nunca baja de lo ya gastado', () => {
    const resultado = proyectarMes(
      base({ movimientos: [movimiento({ importe: 50000, fecha: iso(2026, 6, 1) })] }),
      dia(2026, 6, 15),
    );
    expect(resultado.minimo).toBeGreaterThanOrEqual(resultado.gastado);
  });
});

describe('gasto por día', () => {
  it('devuelve un hueco por cada día del mes', () => {
    const dias = gastoPorDia(base(), dia(2026, 6, 15));
    expect(dias).toHaveLength(30);
    expect(dias[0]?.dia).toBe(1);
  });

  it('marca como futuros los días que no han llegado', () => {
    const dias = gastoPorDia(base(), dia(2026, 6, 15));
    expect(dias[14]?.futuro).toBe(false);
    expect(dias[15]?.futuro).toBe(true);
  });

  it('empieza la semana en lunes', () => {
    // El 1 de junio de 2026 es lunes
    expect(gastoPorDia(base(), dia(2026, 6, 15))[0]?.diaSemana).toBe(0);
  });

  it('suma los gastos de cada día', () => {
    const dias = gastoPorDia(
      base({
        movimientos: [
          movimiento({ importe: 1000, fecha: iso(2026, 6, 5) }),
          movimiento({ importe: 2500, fecha: iso(2026, 6, 5) }),
        ],
      }),
      dia(2026, 6, 15),
    );
    expect(dias[4]?.total).toBe(3500);
  });
});

describe('top comercios', () => {
  it('ordena por gasto y calcula el ticket medio', () => {
    const movimientos = [
      movimiento({ concepto: 'Mercadona', comercioNorm: 'mercadona', importe: 4000, fecha: iso(2026, 6, 3) }),
      movimiento({ concepto: 'Mercadona', comercioNorm: 'mercadona', importe: 6000, fecha: iso(2026, 6, 10) }),
      movimiento({ concepto: 'Bar', comercioNorm: 'bar', importe: 1500, fecha: iso(2026, 6, 4) }),
    ];

    const [primero, segundo] = topComercios(base({ movimientos }), dia(2026, 6, 15));

    expect(primero?.nombre).toBe('Mercadona');
    expect(primero?.visitas).toBe(2);
    expect(primero?.ticketMedio).toBe(5000);
    expect(segundo?.nombre).toBe('Bar');
  });

  it('enseña el nombre tal y como se escribe, no el normalizado', () => {
    const movimientos = [
      movimiento({ concepto: 'Cafetería Central', comercioNorm: 'cafeteria central', importe: 200, fecha: iso(2026, 6, 3) }),
      movimiento({ concepto: 'Cafetería Central', comercioNorm: 'cafeteria central', importe: 200, fecha: iso(2026, 6, 4) }),
    ];
    expect(topComercios(base({ movimientos }), dia(2026, 6, 15))[0]?.nombre).toBe('Cafetería Central');
  });
});

describe('racha', () => {
  it('cuenta los días seguidos por debajo del límite, sin contar hoy', () => {
    const movimientos = [1, 2, 3, 4].map((d) =>
      movimiento({ importe: 1000, fecha: iso(2026, 6, d) }),
    );
    // Límite 20 €/día: los cuatro días anteriores cumplen
    expect(calcularRacha(base({ movimientos }), 2000, dia(2026, 6, 5)).dias).toBe(4);
  });

  it('se corta el día que te pasas', () => {
    const movimientos = [
      movimiento({ importe: 1000, fecha: iso(2026, 6, 1) }),
      movimiento({ importe: 9000, fecha: iso(2026, 6, 3) }),
      movimiento({ importe: 1000, fecha: iso(2026, 6, 4) }),
    ];
    expect(calcularRacha(base({ movimientos }), 2000, dia(2026, 6, 5)).dias).toBe(1);
  });

  it('avisa si hoy ya va camino de romperla', () => {
    const hoy = [movimiento({ importe: 5000, fecha: iso(2026, 6, 5) })];
    const racha = calcularRacha(base({ movimientos: hoy }), 2000, dia(2026, 6, 5));
    expect(racha.hoyEnRiesgo).toBe(true);
    expect(racha.gastoHoy).toBe(5000);
  });

  it('sin margen diario no hay racha que contar', () => {
    expect(calcularRacha(base(), 0, dia(2026, 6, 5)).dias).toBe(0);
  });
});
