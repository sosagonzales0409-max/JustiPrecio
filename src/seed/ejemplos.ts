// Datos de ejemplo para desarrollo (sección "Desarrollo" de Ajustes, solo en __DEV__).
// Se guardan con la MISMA API que usan las pantallas: si un ejemplo no cumple
// una regla de la app (precio obligatorio, unidades permitidas…), falla igual.
import { createLocalApi } from "@/api/local/servicios";
import type { NewIngredient, Unidad } from "@/contract/ingredients";
import type { PricingOptions } from "@/contract/pricing";
import type { RecipeDraft, RecipeItem } from "@/contract/recipes";
import { createRepos } from "@/db/repos";
import type { Db } from "@/db/repos/tipos";
import { businessLogo, ingredients, recipes, settings } from "@/db/schema";
import { SUGERIDOS } from "@/seed/sugeridos";

// Cuántas recetas cargar. Más de las 5 de base se generan como variantes,
// para ver listas y buscador con el máximo esperado (~50).
export const RECETAS_DE_EJEMPLO = 50;

// Como en el formulario: nombre, paquete y precio. Las piezas por kilo solo
// llegan si el nombre es de un sugerido (huevo ≈ 16), igual que en la app.
const ing = (
  nombre: string,
  presentacionCantidad: string,
  presentacionUnidad: NewIngredient["presentacionUnidad"],
  precio: string,
): NewIngredient => ({
  nombre,
  presentacionCantidad,
  presentacionUnidad,
  precio,
  piezasPorKg: SUGERIDOS.find((s) => s.nombre === nombre)?.piezasPorKg ?? null,
});

const INGREDIENTES: NewIngredient[] = [
  ing("Harina de trigo", "1", "kg", "22"),
  ing("Huevo", "1", "kg", "48"),
  ing("Azúcar", "1", "kg", "30"),
  ing("Mantequilla", "225", "g", "55"),
  ing("Leche entera", "1", "l", "28"),
  ing("Cocoa", "250", "g", "45"),
  ing("Chocolate semiamargo", "1", "kg", "207"),
  ing("Avena", "1", "kg", "40"),
  ing("Leche condensada", "387", "g", "28"),
  ing("Leche evaporada", "360", "ml", "22.50"),
  ing("Queso crema", "190", "g", "21"),
  ing("Grenetina", "100", "g", "38"),
];

// Las líneas nombran al ingrediente; el id se resuelve al cargar.
type Linea = [nombre: string, cantidad: string, unidad: Unidad, paqueteCompleto?: boolean];
type RecetaBase = Omit<RecipeDraft, "items"> & { items: Linea[]; venta: PricingOptions };

const receta = (
  nombre: string,
  piezas: number,
  items: Linea[],
  empaque: string,
  gastosFijos: string,
  venta: Partial<PricingOptions> = {},
): RecetaBase => ({
  nombre,
  venderPorPiezas: piezas > 1,
  piezas,
  items,
  empaque,
  gastosFijos,
  notas: "",
  venta: { gananciaPct: 100, redondear: true, precioPropio: null, ...venta },
});

const RECETAS: RecetaBase[] = [
  receta(
    "Pastel de chocolate",
    1,
    [
      ["Harina de trigo", "250", "g"],
      ["Huevo", "4", "pza"],
      ["Mantequilla", "225", "g"],
      ["Cocoa", "100", "g"],
      ["Leche entera", "1", "taza"],
      ["Chocolate semiamargo", "400", "g"],
    ],
    "25",
    "20",
    { gananciaPct: 150 },
  ),
  receta(
    "Galletas de avena",
    24,
    [
      ["Avena", "300", "g"],
      ["Harina de trigo", "200", "g"],
      ["Mantequilla", "225", "g"],
      ["Huevo", "2", "pza"],
    ],
    "2",
    "10",
    // Cuesta ≈$5.64 cada una: con su precio de $5 se ve "Pierdes dinero" (D54).
    { precioPropio: "5" },
  ),
  receta(
    "Flan napolitano",
    1,
    [
      ["Leche condensada", "387", "g", true],
      ["Leche evaporada", "360", "ml"],
      ["Huevo", "5", "pza"],
      ["Queso crema", "190", "g"],
    ],
    "",
    "10",
  ),
  receta(
    "Gelatina de mosaico",
    1,
    [
      ["Grenetina", "30", "g"],
      ["Leche condensada", "200", "g", true],
      ["Leche entera", "2", "taza"],
    ],
    "15",
    "5",
  ),
  receta(
    "Conchas de vainilla",
    20,
    [
      ["Harina de trigo", "500", "g"],
      ["Mantequilla", "100", "g"],
      ["Huevo", "2", "pza"],
      ["Azúcar", "150", "g"],
    ],
    "1.50",
    "15",
    { gananciaPct: 120 },
  ),
];

// Borra recetas e ingredientes (con sus líneas y fotos).
// Primero las recetas: sus líneas no dejan borrar ingredientes en uso.
function borrarRecetasEIngredientes(db: Db) {
  db.delete(recipes).run();
  db.delete(ingredients).run();
}

// Deja la app como recién instalada, Ajustes incluidos.
export function borrarTodo(db: Db) {
  borrarRecetasEIngredientes(db);
  db.delete(settings).run();
  db.delete(businessLogo).run();
}

// Reemplaza recetas e ingredientes por los ejemplos. Ajustes no se tocan.
export async function cargarEjemplos(db: Db) {
  borrarRecetasEIngredientes(db);
  const api = createLocalApi(createRepos(db));

  const ids = new Map<string, string>();
  for (const datos of INGREDIENTES) ids.set(datos.nombre, (await api.saveIngredient(datos)).id);
  const idDe = (nombre: string) => {
    const id = ids.get(nombre);
    if (!id) throw new Error(`Ejemplo sin ingrediente: ${nombre}`);
    return id;
  };
  const aItem = ([nombre, cantidad, unidad, paqueteCompleto = false]: Linea): RecipeItem => ({
    ingredienteId: idDe(nombre),
    cantidad,
    unidad,
    paqueteCompleto,
  });

  for (let i = 0; i < RECETAS_DE_EJEMPLO; i++) {
    const { venta, ...base } = RECETAS[i % RECETAS.length];
    const vuelta = Math.floor(i / RECETAS.length);
    const { id } = await api.saveRecipe({
      ...base,
      nombre: vuelta === 0 ? base.nombre : `${base.nombre} ${vuelta + 1}`,
      items: base.items.map(aItem),
    });
    await api.saveSaleOptions(id, venta);
  }

  // Sube un insumo que solo usa el pastel, para ver el aviso "precio cambió" en Home.
  await api.updateIngredient(idDe("Chocolate semiamargo"), {
    nombre: "Chocolate semiamargo",
    presentacionCantidad: "1",
    presentacionUnidad: "kg",
    precio: "225",
  });
}
