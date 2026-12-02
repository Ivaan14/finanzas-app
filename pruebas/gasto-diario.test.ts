import { describe, expect, it } from 'vitest';

import { calcularGastoDiarioSeguro } from '@/lib/motor/gasto-diario';

import { base, cuenta, dia, iso, movimiento, recurrente } from './ayudas';

describe('gasto diario seguro', () => {
  it('reparte el saldo líquido entre los días que quedan, hoy incluido', () => {
    const corriente = cuenta({ id: 'c1', saldoInicial: 31000 });
    const resultado = calcularGastoDiarioSeguro(
      base({ cuentas: [corriente] }),
      dia(2026, 6, 30), // último día de junio: queda 1
    );

    expect(resultado.diasRestantes).toBe(1);
    expect(resultado.importeDiario).toBe(31000);
  });

  it('descuenta los recibos que aún no han pasado', () => {
    const corriente = cuenta({ id: 'c1', saldoInicial: 100000 });
    const resultado = calcularGastoDiarioSeguro(
      base({
        cuentas: [corriente],
        recurrentes: [recurrente({ cuentaId: 'c1', importe: 40000, diaDelMes: 28 })],
      }),
      dia(2026, 6, 29), // quedan 2 días; el recibo del 28 ya pasó
    );

    expect(resultado.recurrentesPendientes).toBe(0);

    const antes = calcularGastoDiarioSeguro(
      base({
        cuentas: [corriente],
        recurrentes: [recurrente({ cuentaId: 'c1', importe: 40000, diaDelMes: 28 })],
      }),
      dia(2026, 6, 27),
    );

    expect(antes.recurrentesPendientes).toBe(40000);
    expect(antes.disponible).toBe(60000);
  });

  it('da por pagado un recibo si ya hay un gasto parecido este mes', () => {
    const resultado = calcularGastoDiarioSeguro(
      base({
        cuentas: [cuenta({ id: 'c1', saldoInicial: 100000 })],
        recurrentes: [recurrente({ nombre: 'Netflix', importe: 1299, diaDelMes: 20 })],
        movimientos: [
          movimiento({ concepto: 'Netflix', importe: 1299, fecha: iso(2026, 6, 7), cuentaId: 'c1' }),
        ],
      }),
      dia(2026, 6, 10),
    );

    expect(resultado.recurrentesPendientes).toBe(0);
  });

  it('solo cuenta el dinero líquido: el ahorro no se gasta a diario', () => {
    const resultado = calcularGastoDiarioSeguro(
      base({
        cuentas: [
          cuenta({ id: 'c1', saldoInicial: 30000 }),
          cuenta({ id: 'c2', tipo: 'AHORRO', saldoInicial: 500000 }),
        ],
      }),
      dia(2026, 6, 30),
    );

    expect(resultado.saldoLiquido).toBe(30000);
  });

  it('reserva el ahorro que falta para la meta del mes', () => {
    const resultado = calcularGastoDiarioSeguro(
      base({
        cuentas: [cuenta({ id: 'c1', saldoInicial: 100000 })],
        objetivos: [{ id: 'o1', anio: 2026, mes: 6, importe: 25000, esDemo: false }],
      }),
      dia(2026, 6, 30),
    );

    expect(resultado.ahorroPendiente).toBe(25000);
    expect(resultado.importeDiario).toBe(75000);
  });

  it('descuenta de la meta lo que ya se ha apartado', () => {
    const resultado = calcularGastoDiarioSeguro(
      base({
        cuentas: [cuenta({ id: 'c1', saldoInicial: 100000 }), cuenta({ id: 'c2', tipo: 'AHORRO' })],
        huchas: [{ ...{ id: 'h1', nombre: 'Colchón', importeMeta: 100000, fechaObjetivo: null, esPrincipal: true, color: '#000', archivada: false, esDemo: false, cuentaId: 'c2', creadaEn: '' } }],
        objetivos: [{ id: 'o1', anio: 2026, mes: 6, importe: 25000, esDemo: false }],
        movimientos: [
          movimiento({
            tipo: 'TRANSFERENCIA',
            importe: 10000,
            cuentaId: 'c1',
            cuentaDestinoId: 'c2',
            huchaId: 'h1',
            fecha: iso(2026, 6, 5),
          }),
        ],
      }),
      dia(2026, 6, 30),
    );

    expect(resultado.ahorroPendiente).toBe(15000);
  });

  it('enseña 0 y avisa cuando no llega', () => {
    const resultado = calcularGastoDiarioSeguro(
      base({
        cuentas: [cuenta({ id: 'c1', saldoInicial: 10000 })],
        recurrentes: [recurrente({ cuentaId: 'c1', importe: 50000, diaDelMes: 28 })],
      }),
      dia(2026, 6, 20),
    );

    expect(resultado.enNumerosRojos).toBe(true);
    expect(resultado.importeDiario).toBe(0);
    expect(resultado.disponible).toBeLessThan(0);
  });
});
