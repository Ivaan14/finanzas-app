import { describe, expect, it } from 'vitest';

import {
  aCentimos,
  aTextoImporte,
  calcularRedondeo,
  parsearImporte,
  repartir,
  sumar,
} from '@/lib/dinero';

describe('parsearImporte', () => {
  it('entiende el formato español con símbolo', () => {
    expect(parsearImporte('3,40 €')).toBe(340);
    expect(parsearImporte('1.250,50')).toBe(125050);
  });

  it('entiende el formato inglés', () => {
    expect(parsearImporte('1,250.50')).toBe(125050);
    expect(parsearImporte('3.4')).toBe(340);
  });

  it('devuelve siempre positivo: el signo lo da el tipo de movimiento', () => {
    expect(parsearImporte('-3,40')).toBe(340);
    expect(parsearImporte(-7)).toBe(700);
  });

  it('trata como miles un grupo de tres cifras', () => {
    expect(parsearImporte('1.250')).toBe(125000);
    expect(parsearImporte('1,250')).toBe(125000);
  });

  it('rechaza lo que no es un número', () => {
    expect(parsearImporte('abc')).toBeNull();
    expect(parsearImporte('')).toBeNull();
    expect(parsearImporte('€')).toBeNull();
  });

  it('acepta el cero', () => {
    expect(parsearImporte('0,00')).toBe(0);
  });
});

describe('aritmética en céntimos', () => {
  it('suma sin error de coma flotante', () => {
    // 0,1 + 0,2 en coma flotante da 0,30000000000000004
    expect(sumar(aCentimos(0.1), aCentimos(0.2))).toBe(30);
  });

  it('reparte redondeando al céntimo', () => {
    expect(repartir(1000, 3)).toBe(333);
    expect(repartir(100, 0)).toBe(0);
  });

  it('formatea para los formularios', () => {
    expect(aTextoImporte(125050)).toBe('1250,50');
    expect(aTextoImporte(0)).toBe('0,00');
  });
});

describe('calcularRedondeo', () => {
  it('redondea al euro superior', () => {
    expect(calcularRedondeo(340)).toBe(60);
    expect(calcularRedondeo(1299)).toBe(1);
  });

  it('no hace nada con un importe exacto', () => {
    expect(calcularRedondeo(1000)).toBe(0);
    expect(calcularRedondeo(0)).toBe(0);
  });
});

describe('tamaño legible', () => {
  it('pasa a GB cuando la cifra se dispara', async () => {
    const { tamano } = await import('@/lib/formato-tamano');
    // 549675 MB no se lo lee nadie
    expect(tamano(549_675 * 1_048_576)).toBe('536,8 GB');
    expect(tamano(512 * 1_048_576)).toBe('512 MB');
    expect(tamano(40 * 1024)).toBe('40 KB');
  });
});
