import { describe, expect, test } from "vitest";

import { costearReceta, costoLinea, costoPorUnidadBase, type IngredienteCosteo } from "../../src/core/costeo";
import { Big } from "../../src/core/decimal";
import type { UnidadCodigo } from "../../src/core/unidades";

const ing = (
  cantidad: string,
  unidadCompra: UnidadCodigo,
  precio: string | null,
  piezasPorKg: number | null = null,
): IngredienteCosteo => ({
  presentacionCantidad: new Big(cantidad),
  unidadCompra,
  precio: precio === null ? null : new Big(precio),
  piezasPorKg,
});

const linea = (cantidad: string, unidad: UnidadCodigo, paqueteCompleto = false) => ({
  cantidad: new Big(cantidad),
  unidad,
  paqueteCompleto,
});

const harina = ing("1", "kg", "22");
const huevoPorKilo = ing("1", "kg", "48", 16);
const leche = ing("1", "l", "28");
const lata = ing("387", "g", "28");

describe("costoLinea (golden, DECISIONS §6.5)", () => {
  test("250 g de harina a $22/kg = $5.50", () => {
    expect(costoLinea(linea("250", "g"), harina)?.toFixed(2)).toBe("5.50");
  });

  test("0.25 kg es lo mismo que 250 g", () => {
    expect(costoLinea(linea("0.25", "kg"), harina)?.toFixed(2)).toBe("5.50");
  });

  test("huevo comprado por kilo y usado por pieza: $48/kg, 16 pzas/kg → 4 pzas = $12.00", () => {
    expect(costoLinea(linea("4", "pza"), huevoPorKilo)?.toFixed(2)).toBe("12.00");
  });

  test("1 taza de leche (240 ml) de un litro de $28 = $6.72", () => {
    expect(costoLinea(linea("1", "taza"), leche)?.toFixed(2)).toBe("6.72");
  });

  test("cucharada y cucharadita: 15 ml y 5 ml", () => {
    expect(costoLinea(linea("1", "cda"), leche)?.toFixed(2)).toBe("0.42");
    expect(costoLinea(linea("1", "cdita"), leche)?.toFixed(2)).toBe("0.14");
  });

  test("sin precio devuelve null", () => {
    expect(costoLinea(linea("200", "g"), ing("1", "kg", null))).toBeNull();
  });

  test("unidad incompatible es un error (taza de algo comprado por peso)", () => {
    expect(() => costoLinea(linea("1", "taza"), harina)).toThrow(RangeError);
    expect(() => costoLinea(linea("1", "pza"), harina)).toThrow(RangeError);
  });
});

describe("cobrar el paquete completo (D29): lata de 387 g a $28", () => {
  test("200 g → 1 lata = $28", () => {
    expect(costoLinea(linea("200", "g", true), lata)?.toFixed(2)).toBe("28.00");
  });
  test("387 g → 1 lata = $28", () => {
    expect(costoLinea(linea("387", "g", true), lata)?.toFixed(2)).toBe("28.00");
  });
  test("500 g → 2 latas = $56", () => {
    expect(costoLinea(linea("500", "g", true), lata)?.toFixed(2)).toBe("56.00");
  });
  test("sin el switch, 200 g cuestan lo proporcional", () => {
    expect(costoLinea(linea("200", "g"), lata)?.toFixed(2)).toBe("14.47");
  });
});

describe("costoPorUnidadBase", () => {
  test("harina: $0.022 por gramo", () => {
    expect(costoPorUnidadBase(harina)?.toFixed(3)).toBe("0.022");
  });
});

describe("costearReceta", () => {
  test("suma líneas, gastos fijos y un empaque por pieza; reporta faltantes", () => {
    const r = costearReceta({
      lineas: [
        { linea: linea("250", "g"), ingrediente: harina, nombre: "Harina" },
        { linea: linea("4", "pza"), ingrediente: huevoPorKilo, nombre: "Huevo" },
        { linea: linea("200", "g"), ingrediente: ing("1", "kg", null), nombre: "Azúcar" },
      ],
      gastosFijos: new Big("10"),
      empaqueUnitario: new Big("3"),
      piezas: 12,
    });
    expect(r.costoIngredientes.toFixed(2)).toBe("17.50");
    expect(r.faltantes).toEqual(["Azúcar"]);
    expect(r.empaque.toFixed(2)).toBe("36.00");
    expect(r.costoTotal.toFixed(2)).toBe("63.50");
    // Compra inicial: 1 kg de harina ($22) + 1 kg de huevo ($48); el azúcar sin precio no suma.
    expect(r.compraInicial.toFixed(2)).toBe("70.00");
  });
});
