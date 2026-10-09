import { describe, expect, test } from "vitest";

import { limpiarNombre, normalizarNombre, similitud, UMBRAL_PARECIDO } from "../../src/core/nombres";

describe("limpiarNombre", () => {
  test("quita espacios de más y respeta mayúsculas y acentos", () => {
    expect(limpiarNombre("  Harina   de trigo ")).toBe("Harina de trigo");
    expect(limpiarNombre("Azúcar")).toBe("Azúcar");
  });
});

describe("normalizarNombre", () => {
  test("mayúsculas, acentos y espacios no cambian el nombre", () => {
    expect(normalizarNombre("HUEVO")).toBe("huevo");
    expect(normalizarNombre("  AZÚCAR  Glass ")).toBe("azucar glass");
    expect(normalizarNombre("Limón")).toBe(normalizarNombre("limon"));
  });

  test("la ñ se conserva: Peña y Pena son distintos", () => {
    expect(normalizarNombre("Piña")).toBe("piña");
    expect(normalizarNombre("Peña")).not.toBe(normalizarNombre("Pena"));
  });
});

describe("similitud", () => {
  test("nombres iguales al normalizar valen 1", () => {
    expect(similitud("Huevo", "HUEVO")).toBe(1);
  });

  test("un error de dedo se detecta como parecido", () => {
    expect(similitud("Harina de trgo", "Harina de trigo")).toBeGreaterThanOrEqual(UMBRAL_PARECIDO);
    expect(similitud("Huebo", "Huevo")).toBeGreaterThanOrEqual(UMBRAL_PARECIDO);
    expect(similitud("Mantequila", "Mantequilla")).toBeGreaterThanOrEqual(UMBRAL_PARECIDO);
  });

  test("ingredientes distintos no se marcan como parecidos", () => {
    expect(similitud("Avena", "Harina de trigo")).toBeLessThan(UMBRAL_PARECIDO);
    expect(similitud("Harina de arroz", "Harina de trigo")).toBeLessThan(UMBRAL_PARECIDO);
  });
});
