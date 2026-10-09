import { describe, expect, test } from 'vitest';

import { Big } from '../../src/core/decimal';
import { redondearArriba, redondearPorTramos, type Tramo } from '../../src/core/redondeo';

const r = (precio: string, tramos?: Tramo[]) => redondearPorTramos(new Big(precio), tramos).toFixed(2);

describe('redondearPorTramos (tramos por defecto)', () => {
  test('menos de $50 sube al siguiente peso', () => {
    expect(r('46.46')).toBe('47.00');
    expect(r('0.01')).toBe('1.00');
  });

  test('límite exacto de $50: cae en el tramo de $5 y ya es múltiplo', () => {
    expect(r('49.99')).toBe('50.00');
    expect(r('50.00')).toBe('50.00');
    expect(r('50.01')).toBe('55.00');
  });

  test('entre $50 y $500 sube al siguiente múltiplo de $5', () => {
    expect(r('121.20')).toBe('125.00');
    expect(r('499.99')).toBe('500.00');
  });

  test('límite exacto de $500: cae en el tramo de $10 y no se mueve', () => {
    expect(r('500.00')).toBe('500.00');
    expect(r('500.01')).toBe('510.00');
  });

  test('ejemplo del pastel (§6.4)', () => {
    expect(r('557.50')).toBe('560.00');
    expect(r('562.50')).toBe('570.00');
  });

  test('un precio que ya es múltiplo no se mueve', () => {
    expect(r('47')).toBe('47.00');
    expect(r('0')).toBe('0.00');
  });

  test('rechaza precios negativos', () => {
    expect(() => r('-1')).toThrow(RangeError);
  });
});

describe('redondearPorTramos (tramos personalizados)', () => {
  test('usa los tramos recibidos', () => {
    const tramos: Tramo[] = [
      { hasta: '100', multiplo: '0.50' },
      { hasta: null, multiplo: '20' },
    ];
    expect(r('10.10', tramos)).toBe('10.50');
    expect(r('101', tramos)).toBe('120.00');
  });

  test('el límite `hasta` es exclusivo: el valor exacto cae en el tramo siguiente', () => {
    const tramos: Tramo[] = [
      { hasta: '10', multiplo: '1' },
      { hasta: null, multiplo: '3' },
    ];
    expect(r('9.50', tramos)).toBe('10.00');
    expect(r('10', tramos)).toBe('12.00');
  });

  test('rechaza tramos sin un último tramo abierto', () => {
    expect(() => r('600', [{ hasta: '500', multiplo: '5' }])).toThrow(RangeError);
  });
});

describe('redondearArriba', () => {
  test('sube al siguiente múltiplo', () => {
    expect(redondearArriba(new Big('10.01'), new Big('0.50')).toFixed(2)).toBe('10.50');
    expect(redondearArriba(new Big('10'), new Big('5')).toFixed(2)).toBe('10.00');
  });

  test('rechaza múltiplos de cero o negativos', () => {
    expect(() => redondearArriba(new Big('10'), new Big('0'))).toThrow(RangeError);
  });
});
