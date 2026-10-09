import { describe, expect, test } from "vitest";

import { UNIDADES } from "../../src/contract/ingredients";
import { piezasPorKgAplicable, TIPO_UNIDAD, unidadesPermitidas } from "../../src/core/unidades";

describe("piezasPorKgAplicable", () => {
  test("se conserva si se compró por peso", () => {
    expect(piezasPorKgAplicable("kg", 16)).toBe(16);
    expect(piezasPorKgAplicable("g", 16)).toBe(16);
  });

  test("se descarta si se compró por pieza o por volumen", () => {
    expect(piezasPorKgAplicable("pza", 16)).toBeNull();
    expect(piezasPorKgAplicable("l", 16)).toBeNull();
  });

  test("sin dato queda en null", () => {
    expect(piezasPorKgAplicable("kg", null)).toBeNull();
    expect(piezasPorKgAplicable("kg", undefined)).toBeNull();
  });
});

describe("unidadesPermitidas", () => {
  test("comprado por peso: solo masa", () => {
    expect(unidadesPermitidas("kg")).toEqual(["g", "kg"]);
    expect(unidadesPermitidas("g")).toEqual(["g", "kg"]);
  });

  test("comprado por peso con piezas por kilo (huevo): también pieza", () => {
    expect(unidadesPermitidas("kg", { piezasPorKg: 16 })).toEqual(["g", "kg", "pza"]);
  });

  test("piezas por kilo vacío o en cero no habilita pieza", () => {
    expect(unidadesPermitidas("kg", { piezasPorKg: null })).toEqual(["g", "kg"]);
    expect(unidadesPermitidas("kg", { piezasPorKg: 0 })).toEqual(["g", "kg"]);
  });

  test("comprado por volumen: volumen y medidas de cocina", () => {
    expect(unidadesPermitidas("l")).toEqual(["ml", "l", "taza", "cda", "cdita"]);
    expect(unidadesPermitidas("ml")).toEqual(["ml", "l", "taza", "cda", "cdita"]);
  });

  test("comprado por pieza: solo pieza", () => {
    expect(unidadesPermitidas("pza")).toEqual(["pza"]);
  });

  test("tazas y cucharadas nunca aparecen para lo comprado por peso", () => {
    const porPeso = unidadesPermitidas("kg", { piezasPorKg: 16 });
    expect(porPeso).not.toContain("taza");
    expect(porPeso).not.toContain("cda");
    expect(porPeso).not.toContain("cdita");
  });
});

describe("TIPO_UNIDAD", () => {
  test("cubre todas las unidades del contrato", () => {
    for (const u of UNIDADES) {
      expect(TIPO_UNIDAD[u]).toBeDefined();
    }
  });
});
