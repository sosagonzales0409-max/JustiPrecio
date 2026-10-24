// Datos de ejemplo para desarrollo (sección "Desarrollo" de Ajustes, solo en __DEV__).
// Se guardan con los repositorios, igual que si el usuario los capturara.
import type { Unidad, UnidadCompra } from "@/contract/ingredients";
import type { RecipeItem } from "@/contract/recipes";
import { createRepos } from "@/db/repos";
import type { Db, IngredienteNuevo, RecetaNueva } from "@/db/repos/tipos";
import { businessLogo, ingredients, recipes, settings } from "@/db/schema";

// Cuántas recetas cargar. Más de las 5 de base se generan como variantes,
// para ver listas y buscador con el máximo esperado (~50).
export const RECETAS_DE_EJEMPLO = 50;

const ing = (
  nombre: string,
  presentacionCantidad: string,
  unidadCompra: UnidadCompra,
  precio: string | null,
  unidadHabitual: Unidad,
  piezasPorKg: number | null = null,
): IngredienteNuevo => ({ nombre, presentacionCantidad, unidadCompra, precio, unidadHabitual, piezasPorKg });

const INGREDIENTES: IngredienteNuevo[] = [
  ing("Harina de trigo", "1", "kg", "22", "g"),
  ing("Huevo", "1", "kg", "48", "pza", 16),
  ing("Azúcar", "1", "kg", null, "g"),
  ing("Mantequilla", "225", "g", "55", "g"),
  ing("Leche entera", "1", "l", "28", "taza"),
  ing("Cocoa", "250", "g", "45", "g"),
  ing("Chocolate semiamargo", "1", "kg", "207", "g"),
  ing("Avena", "1", "kg", null, "g"),
  ing("Leche condensada", "387", "g", "28", "g"),
  ing("Leche evaporada", "360", "ml", "22.50", "ml"),
  ing("Queso crema", "190", "g", "21", "g"),
  ing("Grenetina", "1", "kg", null, "g"),
];

// Las líneas nombran al ingrediente; el id se resuelve al cargar.
type Linea = [nombre: string, cantidad: string, unidad: Unidad, paqueteCompleto?: boolean];
type RecetaBase = Omit<RecetaNueva, "items"> & { items: Linea[] };

const receta = (
  nombre: string,
  piezas: number,
  items: Linea[],
  empaque: string,
  gastosFijos: string,
  gananciaPct = 100,
): RecetaBase => ({
  nombre,
  venderPorPiezas: piezas > 1,
  piezas,
  items,
  empaque,
  gastosFijos,
  notas: "",
  gananciaPct,
  redondear: true,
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
    150,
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
    120,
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
export function cargarEjemplos(db: Db) {
  borrarRecetasEIngredientes(db);
  const repos = createRepos(db);

  const ids = new Map(INGREDIENTES.map((datos) => [datos.nombre, repos.ingredientes.crear(datos).id]));
  const aItem = ([nombre, cantidad, unidad, paqueteCompleto = false]: Linea): RecipeItem => ({
    ingredienteId: ids.get(nombre)!,
    cantidad,
    unidad,
    paqueteCompleto,
  });

  for (let i = 0; i < RECETAS_DE_EJEMPLO; i++) {
    const base = RECETAS[i % RECETAS.length];
    const vuelta = Math.floor(i / RECETAS.length);
    repos.recetas.crear({
      ...base,
      nombre: vuelta === 0 ? base.nombre : `${base.nombre} ${vuelta + 1}`,
      items: base.items.map(aItem),
    });
  }

  // Sube un insumo que solo usa el pastel, para ver el aviso "precio cambió" en Home.
  repos.ingredientes.actualizar(
    ids.get("Chocolate semiamargo")!,
    { nombre: "Chocolate semiamargo", presentacionCantidad: "1", unidadCompra: "kg", precio: "225" },
    true,
  );
}
