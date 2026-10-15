import { beforeEach, describe, expect, test } from "vitest";

import type { ApiClient } from "../../src/api/client";
import { createLocalApi } from "../../src/api/local/servicios";
import type { NewIngredient } from "../../src/contract/ingredients";
import type { RecipeDraft } from "../../src/contract/recipes";
import { createRepos } from "../../src/db/repos";
import type { Db } from "../../src/db/repos/tipos";
import { recipePriceSnapshots } from "../../src/db/schema";
import { dbDePrueba } from "../db/db-de-prueba";

let db: Db;
let api: ApiClient;

beforeEach(() => {
  db = dbDePrueba();
  api = createLocalApi(createRepos(db));
});

const nuevoIngrediente = (datos: Partial<NewIngredient> = {}) =>
  api.saveIngredient({
    nombre: "Harina",
    presentacionCantidad: "1",
    presentacionUnidad: "kg",
    precio: "30",
    piezasPorKg: null,
    ...datos,
  });

const borrador = (items: RecipeDraft["items"], datos: Partial<RecipeDraft> = {}): RecipeDraft => ({
  nombre: "Pastel",
  venderPorPiezas: false,
  piezas: 1,
  items,
  empaque: "",
  gastosFijos: "",
  notas: "",
  ...datos,
});

const linea = (ingredienteId: string, cantidad = "500") => ({
  ingredienteId,
  cantidad,
  unidad: "g" as const,
  paqueteCompleto: false,
});

const fotos = () => db.select().from(recipePriceSnapshots).all();

describe("recetas", () => {
  test("una receta nueva toma la ganancia y el redondeo de Ajustes", async () => {
    await api.updateSettings({ nombreNegocio: "", contacto: "", gananciaPct: 50, gastosFijos: "", redondear: false });
    const harina = await nuevoIngrediente();
    const { id } = await api.saveRecipe(borrador([linea(harina.id)]));

    const p = await api.getPricing(id);
    // 500 g de un kilo de $30 = $15; +50 % = $22.50, sin redondeo.
    expect(p).toMatchObject({ gananciaPct: 50, redondear: false });
    expect(p?.costoTotal.amount).toBe("15.00");
    expect(p?.precioUnitario.amount).toBe("22.50");
  });

  test("BACK rechaza una ganancia fuera de rango", async () => {
    const harina = await nuevoIngrediente();
    const { id } = await api.saveRecipe(borrador([linea(harina.id)]));
    await expect(api.saveSaleOptions(id, { gananciaPct: 1500, redondear: true })).rejects.toThrow();
    await expect(api.previewPricing(id, { gananciaPct: -1, redondear: true })).rejects.toThrow();
  });

  test("no acepta ingredientes que no existen", async () => {
    await expect(api.saveRecipe(borrador([linea("no-existe")]))).rejects.toThrow();
  });

  test("al editarla, los montos en cero regresan vacíos al formulario", async () => {
    const harina = await nuevoIngrediente();
    const { id } = await api.saveRecipe(borrador([linea(harina.id)], { gastosFijos: "10" }));
    await api.updateRecipe(id, borrador([linea(harina.id, "250")], { gastosFijos: "" }));

    expect(await api.getRecipe(id)).toMatchObject({ empaque: "", gastosFijos: "", items: [{ cantidad: "250" }] });
  });

  test("guarda una foto del precio solo si la receta está completa", async () => {
    const harina = await nuevoIngrediente();
    const azucar = await nuevoIngrediente({ nombre: "Azúcar", precio: "" });

    await api.saveRecipe(borrador([linea(harina.id)]));
    await api.saveRecipe(borrador([linea(harina.id), linea(azucar.id)]));

    expect(fotos()).toHaveLength(1);
  });
});

describe("aviso de precio cambiado", () => {
  test("sube un insumo: se avisa en Home y se quita al ver el Resultado", async () => {
    const harina = await nuevoIngrediente();
    const { id } = await api.saveRecipe(borrador([linea(harina.id)]));

    const { recetasAfectadas } = await api.updateIngredientPrice(harina.id, {
      presentacionCantidad: "1",
      presentacionUnidad: "kg",
      precio: "40",
    });
    expect(recetasAfectadas).toBe(1);
    expect((await api.listRecipes())[0]).toMatchObject({ precioCambio: true, costo: { amount: "20.00" } });
    expect(fotos()).toHaveLength(2); // al crearla y al subir la harina

    await api.getPricing(id);
    expect((await api.listRecipes())[0].precioCambio).toBe(false);
  });

  test("no deja cambiar la presentación a otro tipo de unidad", async () => {
    const harina = await nuevoIngrediente();
    await expect(
      api.updateIngredientPrice(harina.id, { presentacionCantidad: "1", presentacionUnidad: "l", precio: "40" }),
    ).rejects.toThrow("mismo tipo");
  });
});

describe("ingredientes", () => {
  test("no se repite un nombre aunque cambien acentos o mayúsculas", async () => {
    await nuevoIngrediente({ nombre: "Azúcar" });
    await expect(nuevoIngrediente({ nombre: "  azucar " })).rejects.toThrow("Ya existe");
  });

  test("un sugerido desaparece de la lista al crearlo", async () => {
    await nuevoIngrediente({ nombre: "Huevo", piezasPorKg: 16 });
    const sugeridos = await api.listSuggestedIngredients();
    expect(sugeridos.map((s) => s.nombre)).not.toContain("Huevo");
  });

  test("solo se borra si ninguna receta lo usa", async () => {
    const harina = await nuevoIngrediente();
    const sal = await nuevoIngrediente({ nombre: "Sal" });
    await api.saveRecipe(borrador([linea(harina.id)]));

    await expect(api.deleteIngredient(harina.id)).rejects.toThrow("Se usa en 1 receta");
    await api.deleteIngredient(sal.id);
    expect((await api.listIngredients()).map((i) => i.nombre)).toEqual(["Harina"]);
  });

  test("el detalle dice en qué recetas se usa", async () => {
    const harina = await nuevoIngrediente();
    await api.saveRecipe(borrador([linea(harina.id)]));
    expect(await api.getIngredient(harina.id)).toMatchObject({ recetas: 1, usadoEn: [{ nombre: "Pastel" }] });
  });
});

describe("ajustes", () => {
  test("sin guardar: valores iniciales; guardados: se leen igual", async () => {
    expect(await api.getSettings()).toMatchObject({ gananciaPct: 100, gastosFijos: "", redondear: true });
    const datos = { nombreNegocio: "Dulces Ana", contacto: "55 1234", gananciaPct: 80, gastosFijos: "12.5", redondear: false };
    await api.updateSettings(datos);
    expect(await api.getSettings()).toEqual({ ...datos, gastosFijos: "12.50" });
  });
});
