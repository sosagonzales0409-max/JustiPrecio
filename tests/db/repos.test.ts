import { beforeEach, describe, expect, test } from "vitest";

import { createRepos, type Repos } from "../../src/db/repos";
import type { Db } from "../../src/db/repos/tipos";
import { dbDePrueba } from "./db-de-prueba";

let db: Db;
let repos: Repos;

beforeEach(() => {
  db = dbDePrueba();
  repos = createRepos(db);
});

const harina = () =>
  repos.ingredientes.crear({
    nombre: "Harina",
    unidadCompra: "kg",
    presentacionCantidad: "1",
    precio: "32.50",
    piezasPorKg: null,
    unidadHabitual: "g",
  });

const azucar = () =>
  repos.ingredientes.crear({
    nombre: "Azúcar",
    unidadCompra: "kg",
    presentacionCantidad: "1",
    precio: null,
    piezasPorKg: null,
    unidadHabitual: "g",
  });

const linea = (ingredienteId: string, cantidad = "100") => ({
  ingredienteId,
  cantidad,
  unidad: "g" as const,
  paqueteCompleto: false,
});

const nuevaReceta = (ingredienteIds: string[]) =>
  repos.recetas.crear({
    nombre: "Pastel",
    venderPorPiezas: false,
    piezas: 1,
    items: ingredienteIds.map((id) => linea(id)),
    empaque: "",
    gastosFijos: "15.5",
    notas: "",
    gananciaPct: 100,
    redondear: true,
    precioPropio: null,
  });

describe("ingredientes", () => {
  test("guarda en centavos y devuelve pesos", () => {
    expect(repos.ingredientes.obtener(harina().id)?.precio).toBe("32.50");
    expect(repos.ingredientes.obtener(azucar().id)?.precio).toBeNull();
  });

  test("sin cambio de precio solo guarda los datos", () => {
    const { id } = harina();
    nuevaReceta([id]);
    const marcadas = repos.ingredientes.actualizar(
      id,
      { nombre: "Harina de trigo", presentacionCantidad: "1", unidadCompra: "kg", precio: "32.50" },
      false,
    );
    expect(marcadas).toBe(0);
    expect(repos.ingredientes.obtener(id)?.nombre).toBe("Harina de trigo");
  });

  test("se borra si ninguna receta lo usa", () => {
    const { id } = harina();
    repos.ingredientes.borrar(id);
    expect(repos.ingredientes.listar()).toHaveLength(0);
  });

  test("la base no deja borrar uno que una receta usa", () => {
    const { id } = harina();
    nuevaReceta([id]);
    expect(() => repos.ingredientes.borrar(id)).toThrow();
  });
});

describe("recetas", () => {
  test("se guarda con sus líneas en orden", () => {
    const h = harina();
    const a = azucar();
    const { id } = nuevaReceta([a.id, h.id]);
    const r = repos.recetas.obtener(id);
    expect(r?.items.map((it) => it.ingredienteId)).toEqual([a.id, h.id]);
    expect(r?.empaque).toBe("0.00");
    expect(r?.gastosFijos).toBe("15.50");
  });

  test("al editar, las líneas se reemplazan completas", () => {
    const h = harina();
    const a = azucar();
    const { id } = nuevaReceta([h.id]);
    const r = repos.recetas.obtener(id)!;
    repos.recetas.actualizar(id, { ...r, nombre: "Pastel grande", items: [linea(a.id, "50"), linea(h.id, "300")] });

    expect(repos.recetas.obtener(id)).toMatchObject({
      nombre: "Pastel grande",
      items: [
        { ingredienteId: a.id, cantidad: "50" },
        { ingredienteId: h.id, cantidad: "300" },
      ],
    });
  });

  test("ganancia y redondeo se guardan aparte de la edición", () => {
    const { id } = nuevaReceta([harina().id]);
    repos.recetas.guardarOpcionesVenta(id, { gananciaPct: 150, redondear: false, precioPropio: "45.5" });
    expect(repos.recetas.obtener(id)).toMatchObject({ gananciaPct: 150, redondear: false, precioPropio: "45.50" });
    repos.recetas.guardarOpcionesVenta(id, { gananciaPct: 150, redondear: false, precioPropio: null });
    expect(repos.recetas.obtener(id)?.precioPropio).toBeNull();
  });

  test("al borrarla se van sus líneas; el ingrediente se queda", () => {
    const h = harina();
    const { id } = nuevaReceta([h.id]);

    repos.recetas.borrar(id);
    expect(repos.recetas.listar()).toHaveLength(0);
    expect(repos.recetas.queUsan(h.id)).toHaveLength(0);
    expect(repos.ingredientes.obtener(h.id)).not.toBeNull();
  });
});

describe("fotos del producto", () => {
  test("una por receta: guardar otra la reemplaza, y se va con la receta", () => {
    const { id } = nuevaReceta([harina().id]);
    repos.imagenes.guardar({ recetaId: id, base64: "AAA", ancho: 4, alto: 3 });
    repos.imagenes.guardar({ recetaId: id, base64: "BBB", ancho: 8, alto: 6 });
    expect(repos.imagenes.obtener(id)).toEqual({ recetaId: id, base64: "BBB", ancho: 8, alto: 6 });

    repos.recetas.borrar(id);
    expect(repos.imagenes.obtener(id)).toBeNull();
  });
});

describe("consultas por ingrediente", () => {
  test("trae solo los ingredientes pedidos", () => {
    const h = harina();
    azucar();
    expect(repos.ingredientes.obtenerVarios([h.id]).map((i) => i.nombre)).toEqual(["Harina"]);
    expect(repos.ingredientes.obtenerVarios([])).toEqual([]);
  });

  test("cuenta en cuántas recetas se usa cada uno y cuáles son", () => {
    const h = harina();
    const a = azucar();
    const pastel = nuevaReceta([h.id, a.id]).id;
    const pan = nuevaReceta([h.id]).id;

    const usos = repos.ingredientes.contarUsos();
    expect(usos.get(h.id)).toBe(2);
    expect(usos.get(a.id)).toBe(1);
    // Se crean en el mismo milisegundo: se compara sin importar el orden.
    expect(new Set(repos.recetas.queUsan(h.id).map((r) => r.id))).toEqual(new Set([pastel, pan]));
    expect(repos.recetas.queUsan(a.id).map((r) => r.id)).toEqual([pastel]);
  });
});

describe("aviso de precio cambiado", () => {
  test("se marca en las recetas que usan el insumo y se quita al revisar", () => {
    const h = harina();
    const a = azucar();
    const conHarina = nuevaReceta([h.id]).id;
    const sinHarina = nuevaReceta([a.id]).id;
    expect(repos.recetas.obtener(conHarina)?.precioCambio).toBe(false);

    const marcadas = repos.ingredientes.actualizar(
      h.id,
      { nombre: "Harina", presentacionCantidad: "1", unidadCompra: "kg", precio: "38" },
      true,
    );
    expect(marcadas).toBe(1);
    expect(repos.recetas.obtener(conHarina)?.precioCambio).toBe(true);
    expect(repos.recetas.obtener(sinHarina)?.precioCambio).toBe(false);

    repos.recetas.marcarPrecioRevisado(conHarina);
    expect(repos.recetas.obtener(conHarina)?.precioCambio).toBe(false);
  });
});

describe("ajustes", () => {
  test("no existen hasta guardarlos; guardar dos veces actualiza la misma fila", () => {
    expect(repos.ajustes.obtener()).toBeNull();
    const datos = { gananciaPct: 120, gastosFijos: "", redondear: true };
    repos.ajustes.guardar(datos);
    repos.ajustes.guardar({ ...datos, gastosFijos: "20" });
    expect(repos.ajustes.obtener()).toEqual({ ...datos, gastosFijos: "20.00" });
  });
});
