import { describe, expect, it } from 'vitest';

import { conProgreso, listarHuchas, saldosHuchas } from '@/lib/motor/huchas';

import { base, dia, hucha, iso, movimiento } from './ayudas';

describe('saldo de las huchas', () => {
  it('suma lo que entra en la cuenta de la hucha', () => {
    const colchon = hucha({ id: 'h1', cuentaId: 'ahorro' });
    const saldos = saldosHuchas(
      base({
        huchas: [colchon],
        movimientos: [
          movimiento({ tipo: 'TRANSFERENCIA', importe: 25000, cuentaId: 'nomina', cuentaDestinoId: 'ahorro', huchaId: 'h1' }),
          movimiento({ tipo: 'TRANSFERENCIA', importe: 25000, cuentaId: 'nomina', cuentaDestinoId: 'ahorro', huchaId: 'h1' }),
        ],
      }),
    );

    expect(saldos.get('h1')).toBe(50000);
  });

  it('resta lo que sale de la cuenta de la hucha', () => {
    const colchon = hucha({ id: 'h1', cuentaId: 'ahorro' });
    const saldos = saldosHuchas(
      base({
        huchas: [colchon],
        movimientos: [
          movimiento({ tipo: 'TRANSFERENCIA', importe: 50000, cuentaId: 'nomina', cuentaDestinoId: 'ahorro', huchaId: 'h1' }),
          movimiento({ tipo: 'TRANSFERENCIA', importe: 20000, cuentaId: 'ahorro', cuentaDestinoId: 'nomina', huchaId: 'h1' }),
        ],
      }),
    );

    expect(saldos.get('h1')).toBe(30000);
  });
});

describe('progreso y aportación sugerida', () => {
  it('reparte lo que falta entre los meses que quedan', () => {
    const resultado = conProgreso(
      hucha({ importeMeta: 110000, fechaObjetivo: iso(2026, 12, 15) }),
      20000,
      dia(2026, 6, 10),
    );

    // Faltan 900 € y quedan 7 meses contando junio
    expect(resultado.restante).toBe(90000);
    expect(resultado.mesesRestantes).toBe(7);
    expect(resultado.aportacionSugerida).toBe(12857);
  });

  it('sin fecha objetivo no sugiere nada', () => {
    const resultado = conProgreso(hucha({ importeMeta: 100000 }), 1000, dia(2026, 6, 10));
    expect(resultado.aportacionSugerida).toBeNull();
    expect(resultado.mesesRestantes).toBeNull();
  });

  it('marca la meta cumplida y no pide más', () => {
    const resultado = conProgreso(
      hucha({ importeMeta: 100000, fechaObjetivo: iso(2026, 12, 15) }),
      120000,
      dia(2026, 6, 10),
    );

    expect(resultado.completada).toBe(true);
    expect(resultado.restante).toBe(0);
    expect(resultado.progreso).toBe(1);
    expect(resultado.aportacionSugerida).toBeNull();
  });

  it('la principal va primero en el listado', () => {
    const lista = listarHuchas(
      base({
        huchas: [
          hucha({ id: 'h1', nombre: 'Viaje', creadaEn: '2026-01-01' }),
          hucha({ id: 'h2', nombre: 'Colchón', esPrincipal: true, creadaEn: '2026-05-01' }),
        ],
      }),
    );

    expect(lista[0]?.nombre).toBe('Colchón');
  });

  it('deja fuera las archivadas', () => {
    const lista = listarHuchas(base({ huchas: [hucha({ archivada: true })] }));
    expect(lista).toHaveLength(0);
  });
});
