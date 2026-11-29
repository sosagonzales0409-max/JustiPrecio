import { describe, expect, test } from "vitest";

import { Big } from "../../src/core/decimal";
import { calcularPrecioVenta, gananciaConPrecioPropio } from "../../src/core/precio";

const calcular = (costo: string, piezas: number, ganancia: string, redondear = true) =>
  calcularPrecioVenta({
    costoTotal: new Big(costo),
    piezas,
    gananciaPct: new Big(ganancia),
    redondear,
  });

// Ejemplo del pastel (DECISIONS §6.4): costo $223, ganancia 150 %.
describe("golden: pastel de $223 con 150 %", () => {
  test("entero: $557.50 sube a $560 (tramo de $10)", () => {
    const r = calcular("223", 1, "150");
    expect(r.precioUnitario.toFixed(2)).toBe("560.00");
    expect(r.ganancia.toFixed(2)).toBe("337.00");
    expect(r.gananciaPctReal.toFixed(1)).toBe("151.1");
    expect(r.redondeado).toBe(true);
  });

  test("12 piezas: $46.46 sube a $47 por pieza; total $564", () => {
    const r = calcular("223", 12, "150");
    expect(r.precioUnitario.toFixed(2)).toBe("47.00");
    expect(r.precioTotal.toFixed(2)).toBe("564.00");
    expect(r.ganancia.toFixed(2)).toBe("341.00");
    expect(r.gananciaPctReal.toFixed(1)).toBe("152.9");
  });

  test("con costo $225: $562.50 sube a $570", () => {
    expect(calcular("225", 1, "150").precioUnitario.toFixed(2)).toBe("570.00");
  });
});

describe("sin redondeo", () => {
  test("deja el precio exacto, subido al centavo", () => {
    const r = calcular("223", 12, "150", false);
    // 223 / 12 × 2.5 = 46.458333… → $46.46
    expect(r.precioUnitario.toFixed(2)).toBe("46.46");
    expect(r.redondeado).toBe(false);
  });

  test("un precio exacto no se mueve", () => {
    expect(calcular("100", 1, "100", false).precioUnitario.toFixed(2)).toBe("200.00");
  });
});

describe("ganancia", () => {
  test("ganancia 0 % cobra el costo (redondeado hacia arriba)", () => {
    const r = calcular("223", 1, "0");
    expect(r.precioUnitario.toFixed(2)).toBe("225.00");
    expect(r.ganancia.toFixed(2)).toBe("2.00");
  });

  test("costo 0 no divide entre cero", () => {
    expect(calcular("0", 1, "100").gananciaPctReal.toFixed(1)).toBe("0.0");
  });
});

describe("tu propio precio (D54)", () => {
  const conPrecio = (costo: string, piezas: number, precio: string) =>
    gananciaConPrecioPropio({ costoTotal: new Big(costo), piezas, precioUnitario: new Big(precio) });

  test("pastel de $223 vendido en $450: gana $227", () => {
    const r = conPrecio("223", 1, "450");
    expect(r.ganancia.toFixed(2)).toBe("227.00");
    expect(r.gananciaPctReal.toFixed(1)).toBe("101.8");
    expect(r.redondeado).toBe(false);
  });

  test("12 piezas a $18 no cubren $223: pierde $7", () => {
    const r = conPrecio("223", 12, "18");
    expect(r.precioTotal.toFixed(2)).toBe("216.00");
    expect(r.ganancia.toFixed(2)).toBe("-7.00");
  });

  test("rechaza un precio de 0", () => {
    expect(() => conPrecio("100", 1, "0")).toThrow(RangeError);
  });
});

describe("validaciones", () => {
  test("rechaza piezas inválidas y valores negativos", () => {
    expect(() => calcular("100", 0, "100")).toThrow(RangeError);
    expect(() => calcular("100", 1.5, "100")).toThrow(RangeError);
    expect(() => calcular("100", 1, "-1")).toThrow(RangeError);
  });
});
