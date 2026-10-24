import { beforeEach, describe, expect, test } from "vitest";

import type { ApiClient } from "../../src/api/client";
import { createLocalApi } from "../../src/api/local/servicios";
import type { NewIngredient } from "../../src/contract/ingredients";
import type { RecipeDraft } from "../../src/contract/recipes";
import { createRepos } from "../../src/db/repos";
import type { Db } from "../../src/db/repos/tipos";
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

describe("recetas", () => {
  test("una receta nueva toma la ganancia y el redondeo de Ajustes", async () => {
    await api.updateSettings({ gananciaPct: 50, gastosFijos: "", redondear: false });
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

  test("al borrarla, sus ingredientes quedan libres para eliminarse", async () => {
    const harina = await nuevoIngrediente();
    const { id } = await api.saveRecipe(borrador([linea(harina.id)]));

    await api.deleteRecipe(id);
    expect(await api.listRecipes()).toEqual([]);
    expect(await api.getPricing(id)).toBeNull();
    await api.deleteIngredient(harina.id);
    await expect(api.deleteRecipe(id)).rejects.toThrow("ya no existe");
  });

  test("duplicar copia datos, líneas y ganancia, pero no la foto", async () => {
    const harina = await nuevoIngrediente();
    const borradorOriginal = borrador([linea(harina.id, "250")], {
      venderPorPiezas: true,
      piezas: 12,
      empaque: "3",
      gastosFijos: "20",
      notas: "Horno a 180°",
    });
    const { id } = await api.saveRecipe(borradorOriginal);
    await api.saveSaleOptions(id, { gananciaPct: 150, redondear: false });
    await api.saveRecipeImage(id, { base64: "AAA", ancho: 4, alto: 3 });

    const copia = await api.duplicateRecipe(id);

    expect(copia.id).not.toBe(id);
    expect(await api.getRecipe(copia.id)).toEqual({ ...(await api.getRecipe(id)), nombre: "Pastel (copia)" });
    expect(await api.getPricing(copia.id)).toMatchObject({ gananciaPct: 150, redondear: false });
    expect(await api.getRecipeImage(copia.id)).toBeNull();
    // La original no cambia.
    expect((await api.getRecipe(id))?.nombre).toBe("Pastel");
    expect(await api.getRecipeImage(id)).not.toBeNull();
  });

  test("al duplicar otra vez, el nombre no se repite", async () => {
    const harina = await nuevoIngrediente();
    const { id } = await api.saveRecipe(borrador([linea(harina.id)]));
    await api.duplicateRecipe(id);
    const segunda = await api.duplicateRecipe(id);

    expect((await api.getRecipe(segunda.id))?.nombre).toBe("Pastel (copia 2)");
    await expect(api.duplicateRecipe("no-existe")).rejects.toThrow("ya no existe");
  });
});

describe("plan de compras", () => {
  test("suma entre recetas y por veces, y lo entrega escrito", async () => {
    const harina = await nuevoIngrediente(); // 1 kg a $30
    const mantequilla = await nuevoIngrediente({
      nombre: "Mantequilla",
      presentacionCantidad: "225",
      presentacionUnidad: "g",
      precio: "45",
    });
    const pastel = await api.saveRecipe(borrador([linea(harina.id, "300"), linea(mantequilla.id, "225")]));
    const galletas = await api.saveRecipe(borrador([linea(harina.id, "200")], { nombre: "Galletas" }));

    const plan = await api.getPurchasePlan({
      recetas: [
        { id: pastel.id, veces: 2 },
        { id: galletas.id, veces: 1 },
      ],
    });

    // Harina: 300 × 2 + 200 = 800 g → 1 kg, sobran 200 g. Mantequilla: 450 g → 2 barras.
    expect(plan.lineas).toEqual([
      {
        ingredienteId: harina.id,
        nombre: "Harina",
        necesitas: "800 g",
        comprar: "1 paquete de 1 kg",
        sobra: "200 g",
        costo: expect.objectContaining({ amount: "30.00" }),
      },
      {
        ingredienteId: mantequilla.id,
        nombre: "Mantequilla",
        necesitas: "450 g",
        comprar: "2 paquetes de 225 g",
        sobra: null,
        costo: expect.objectContaining({ amount: "90.00" }),
      },
    ]);
    expect(plan).toMatchObject({ total: { amount: "120.00" }, completo: true, faltantes: [] });
  });

  test("huevo por pieza y cantidades grandes se leen fácil", async () => {
    const huevo = await nuevoIngrediente({ nombre: "Huevo", precio: "48", piezasPorKg: 16 });
    const harina = await nuevoIngrediente({ nombre: "Harina" });
    const { id } = await api.saveRecipe(
      borrador([{ ...linea(huevo.id, "4"), unidad: "pza" }, linea(harina.id, "625")]),
    );

    const plan = await api.getPurchasePlan({ recetas: [{ id, veces: 2 }] });

    expect(plan.lineas.map((l) => [l.nombre, l.necesitas, l.comprar])).toEqual([
      ["Harina", "1.25 kg", "2 paquetes de 1 kg"],
      ["Huevo", "8 pza (≈500 g)", "1 paquete de 1 kg"],
    ]);
  });

  test("avisa los ingredientes sin precio y rechaza entradas malas", async () => {
    const harina = await nuevoIngrediente();
    const azucar = createRepos(db).ingredientes.crear({
      nombre: "Azúcar",
      unidadCompra: "kg",
      presentacionCantidad: "1",
      precio: null,
      piezasPorKg: null,
      unidadHabitual: "g",
    });
    const { id } = await api.saveRecipe(borrador([linea(harina.id), linea(azucar.id)]));

    const plan = await api.getPurchasePlan({ recetas: [{ id, veces: 1 }] });
    expect(plan).toMatchObject({ total: { amount: "30.00" }, completo: false, faltantes: ["Azúcar"] });

    await expect(api.getPurchasePlan({ recetas: [] })).rejects.toThrow();
    await expect(api.getPurchasePlan({ recetas: [{ id, veces: 0 }] })).rejects.toThrow();
    await expect(api.getPurchasePlan({ recetas: [{ id: "no-existe", veces: 1 }] })).rejects.toThrow("ya no existe");
  });
});

describe("foto y compartir", () => {
  test("la foto se guarda, se lee lista para pintar y se quita", async () => {
    const harina = await nuevoIngrediente();
    const { id } = await api.saveRecipe(borrador([linea(harina.id)]));
    expect(await api.getRecipeImage(id)).toBeNull();

    await api.saveRecipeImage(id, { base64: "AAA", ancho: 4, alto: 3 });
    expect(await api.getRecipeImage(id)).toEqual({ uri: "data:image/jpeg;base64,AAA", ancho: 4, alto: 3 });

    await api.removeRecipeImage(id);
    expect(await api.getRecipeImage(id)).toBeNull();
    await expect(api.saveRecipeImage("no-existe", { base64: "AAA", ancho: 4, alto: 3 })).rejects.toThrow();
  });

  test("la ficha trae nombre, precio y los datos del negocio que haya", async () => {
    await api.updateBusiness({
      nombreNegocio: " Dulces Ana ",
      contacto: "",
      redesSociales: "@dulces",
      zonaEntrega: "",
      horario: "",
    });
    const harina = await nuevoIngrediente();
    const { id } = await api.saveRecipe(borrador([linea(harina.id)], { venderPorPiezas: true, piezas: 2 }));

    // $15 de costo / 2 piezas = $7.50; +100 % = $15 por pieza.
    expect(await api.getShareCard(id)).toEqual({
      plantilla: "vitrina",
      nombre: "Pastel",
      precio: (await api.getPricing(id))!.precioUnitario.display,
      detalle: "por pieza",
      negocio: "Dulces Ana",
      contacto: null,
      redesSociales: "@dulces",
      zonaEntrega: null,
      horario: null,
    });
  });

  test("recuerda la plantilla y rechaza una que no existe", async () => {
    const harina = await nuevoIngrediente();
    const { id } = await api.saveRecipe(borrador([linea(harina.id)]));
    await api.saveShareTemplate("vitrina");
    expect((await api.getShareCard(id)).plantilla).toBe("vitrina");
    // @ts-expect-error: una plantilla que no está en la lista
    await expect(api.saveShareTemplate("no-existe")).rejects.toThrow();
  });

  test("no se comparte una receta con precios faltantes", async () => {
    const azucar = createRepos(db).ingredientes.crear({
      nombre: "Azúcar",
      unidadCompra: "kg",
      presentacionCantidad: "1",
      precio: null,
      piezasPorKg: null,
      unidadHabitual: "kg",
    });
    const { id } = await api.saveRecipe(borrador([{ ...linea(azucar.id), unidad: "kg", cantidad: "1" }]));
    await expect(api.getShareCard(id)).rejects.toThrow("Falta el precio de: Azúcar");
  });
});

describe("aviso de precio cambiado", () => {
  test("sube un insumo: se avisa en Home y se quita al ver el Resultado", async () => {
    const harina = await nuevoIngrediente();
    const { id } = await api.saveRecipe(borrador([linea(harina.id)]));

    const { recetasAfectadas } = await api.updateIngredient(harina.id, {
      nombre: "Harina",
      presentacionCantidad: "1",
      presentacionUnidad: "kg",
      precio: "40",
    });
    expect(recetasAfectadas).toBe(1);
    expect((await api.listRecipes())[0]).toMatchObject({ precioCambio: true, costo: { amount: "20.00" } });

    await api.getPricing(id);
    expect((await api.listRecipes())[0].precioCambio).toBe(false);
  });

  test("no deja cambiar la presentación a otro tipo de unidad, aunque nadie lo use", async () => {
    const harina = await nuevoIngrediente();
    await expect(
      api.updateIngredient(harina.id, {
        nombre: "Harina",
        presentacionCantidad: "1",
        presentacionUnidad: "l",
        precio: "40",
      }),
    ).rejects.toThrow("mismo tipo");
  });

  test("cambiar solo el nombre no avisa", async () => {
    const harina = await nuevoIngrediente();
    await api.saveRecipe(borrador([linea(harina.id)]));

    const { recetasAfectadas } = await api.updateIngredient(harina.id, {
      nombre: "Harina de trigo",
      presentacionCantidad: "1.0", // mismo número escrito distinto
      presentacionUnidad: "kg",
      precio: "30.00",
    });
    expect(recetasAfectadas).toBe(0);
    expect((await api.listRecipes())[0].precioCambio).toBe(false);
    expect((await api.getPricing((await api.listRecipes())[0].id))?.lineas[0].nombre).toBe("Harina de trigo");
  });
});

describe("ingredientes", () => {
  test("no se repite un nombre aunque cambien acentos o mayúsculas", async () => {
    await nuevoIngrediente({ nombre: "Azúcar" });
    await expect(nuevoIngrediente({ nombre: "  azucar " })).rejects.toThrow("Ya existe");
  });

  test("el precio es obligatorio al crearlo", async () => {
    await expect(nuevoIngrediente({ precio: "" })).rejects.toThrow();
  });

  test("al editarlo no puede tomar el nombre de otro, pero sí corregir el suyo", async () => {
    const harina = await nuevoIngrediente();
    await nuevoIngrediente({ nombre: "Azúcar" });
    const datos = { presentacionCantidad: "1", presentacionUnidad: "kg" as const, precio: "30" };

    await expect(api.updateIngredient(harina.id, { ...datos, nombre: "azucar" })).rejects.toThrow("Ya existe");
    await api.updateIngredient(harina.id, { ...datos, nombre: "HARINA" });
    expect((await api.getIngredient(harina.id))?.nombre).toBe("HARINA");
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
    const datos = { gananciaPct: 80, gastosFijos: "12.5", redondear: false };
    await api.updateSettings(datos);
    expect(await api.getSettings()).toEqual({ ...datos, gastosFijos: "12.50" });
  });

  test("los datos del negocio y los Ajustes se guardan por separado", async () => {
    const negocio = {
      nombreNegocio: "Dulces Ana",
      contacto: "55 1234",
      redesSociales: "",
      zonaEntrega: "Coyoacán",
      horario: "",
    };
    await api.updateSettings({ gananciaPct: 80, gastosFijos: "", redondear: false });
    await api.updateBusiness(negocio);
    expect(await api.getBusiness()).toEqual(negocio);
    // Guardar uno no borra el otro.
    expect(await api.getSettings()).toMatchObject({ gananciaPct: 80 });
  });

  test("el logo se guarda, se reemplaza y se quita", async () => {
    expect(await api.getLogo()).toBeNull();
    await api.saveLogo({ base64: "AAA", ancho: 1, alto: 1 });
    await api.saveLogo({ base64: "BBB", ancho: 2, alto: 2 });
    expect(await api.getLogo()).toEqual({ uri: "data:image/jpeg;base64,BBB", ancho: 2, alto: 2 });
    await api.removeLogo();
    expect(await api.getLogo()).toBeNull();
  });
});
