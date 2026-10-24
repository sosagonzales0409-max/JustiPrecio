import { describe, expect, test } from "vitest";

import { createLocalApi } from "../../src/api/local/servicios";
import { createRepos } from "../../src/db/repos";
import { TIPO_UNIDAD, unidadesPermitidas } from "../../src/core/unidades";
import { cargarEjemplos, RECETAS_DE_EJEMPLO } from "../../src/seed/ejemplos";
import { SUGERIDOS } from "../../src/seed/sugeridos";
import { dbDePrueba } from "../db/db-de-prueba";

describe("sugeridos: lo que la app permite", () => {
  test.each(SUGERIDOS)("$nombre usa una unidad permitida para cómo se compra", (s) => {
    expect(unidadesPermitidas(s.unidadCompra, { piezasPorKg: s.piezasPorKg })).toContain(s.unidadHabitual);
  });

  test.each(SUGERIDOS.filter((s) => s.piezasPorKg !== null))(
    "$nombre: las piezas por kilo solo van con lo que se compra por peso",
    (s) => {
      expect(TIPO_UNIDAD[s.unidadCompra]).toBe("masa");
      expect(s.piezasPorKg).toBeGreaterThan(0);
    },
  );
});

describe("ejemplos de desarrollo", () => {
  test("se cargan con la misma API que la app, sin romper ninguna regla", async () => {
    const db = dbDePrueba();
    await cargarEjemplos(db);
    const api = createLocalApi(createRepos(db));

    const recetas = await api.listRecipes();
    expect(recetas).toHaveLength(RECETAS_DE_EJEMPLO);
    expect(recetas.every((r) => r.faltantes.length === 0)).toBe(true);
    // Para probar a mano: "precio cambió" (pastel) y "Pierdes dinero" (galletas).
    expect(recetas.some((r) => r.precioCambio)).toBe(true);
    expect(recetas.some((r) => r.pierde)).toBe(true);
    expect((await api.listIngredients()).every((i) => i.precioPaquete !== null)).toBe(true);
  });
});
