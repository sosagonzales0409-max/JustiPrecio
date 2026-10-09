// Datos iniciales del adaptador en memoria, con la forma de las filas de la
// base de datos (ROADMAP §12.1). Los costos NO se escriben aquí: los calcula `core`.
import type { Unidad, UnidadCompra } from "@/contract/ingredients";
import type { RecipeItem } from "@/contract/recipes";

export interface IngredienteRow {
  id: string;
  nombre: string;
  unidadCompra: UnidadCompra;
  presentacionCantidad: string;
  precio: string | null; // precio del paquete en pesos; null = falta precio
  piezasPorKg: number | null;
  unidadHabitual: Unidad;
}

export interface RecetaRow {
  id: string;
  nombre: string;
  venderPorPiezas: boolean;
  piezas: number;
  items: RecipeItem[];
  empaque: string; // pesos por pieza
  gastosFijos: string; // pesos por receta
  notas: string;
  gananciaPct: number;
  redondear: boolean;
  precioCambio: boolean;
}

export interface SugeridoRow {
  nombre: string;
  unidadCompra: UnidadCompra;
  unidadHabitual: Unidad;
  piezasPorKg: number | null;
}

const ing = (
  id: string,
  nombre: string,
  presentacionCantidad: string,
  unidadCompra: UnidadCompra,
  precio: string | null,
  unidadHabitual: Unidad,
  piezasPorKg: number | null = null,
): IngredienteRow => ({ id, nombre, presentacionCantidad, unidadCompra, precio, unidadHabitual, piezasPorKg });

export const SEED_INGREDIENTES: IngredienteRow[] = [
  ing("i1", "Harina de trigo", "1", "kg", "22", "g"),
  ing("i2", "Huevo", "1", "kg", "48", "pza", 16),
  ing("i3", "Azúcar", "1", "kg", null, "g"),
  ing("i4", "Mantequilla", "225", "g", "55", "g"),
  ing("i5", "Leche entera", "1", "l", "28", "taza"),
  ing("i6", "Cocoa", "250", "g", "45", "g"),
  ing("i7", "Chocolate semiamargo", "1", "kg", "207", "g"),
  ing("i8", "Avena", "1", "kg", null, "g"),
  ing("i9", "Leche condensada", "387", "g", "28", "g"),
  ing("i10", "Leche evaporada", "360", "ml", "22.50", "ml"),
  ing("i11", "Queso crema", "190", "g", "21", "g"),
  ing("i12", "Grenetina", "1", "kg", null, "g"),
];

const item = (ingredienteId: string, cantidad: string, unidad: Unidad, paqueteCompleto = false): RecipeItem => ({
  ingredienteId,
  cantidad,
  unidad,
  paqueteCompleto,
});

export const SEED_RECETAS: RecetaRow[] = [
  {
    id: "1",
    nombre: "Pastel de chocolate",
    venderPorPiezas: false,
    piezas: 1,
    items: [
      item("i1", "250", "g"),
      item("i2", "4", "pza"),
      item("i4", "225", "g"),
      item("i6", "100", "g"),
      item("i5", "1", "taza"),
      item("i7", "400", "g"),
    ],
    empaque: "25",
    gastosFijos: "20",
    notas: "",
    gananciaPct: 150,
    redondear: true,
    precioCambio: true,
  },
  {
    id: "2",
    nombre: "Galletas de avena",
    venderPorPiezas: true,
    piezas: 24,
    items: [item("i8", "300", "g"), item("i1", "200", "g"), item("i4", "225", "g"), item("i2", "2", "pza")],
    empaque: "2",
    gastosFijos: "10",
    notas: "",
    gananciaPct: 100,
    redondear: true,
    precioCambio: false,
  },
  {
    id: "3",
    nombre: "Flan napolitano",
    venderPorPiezas: false,
    piezas: 1,
    items: [
      item("i9", "387", "g", true),
      item("i10", "360", "ml"),
      item("i2", "5", "pza"),
      item("i11", "190", "g"),
    ],
    empaque: "0",
    gastosFijos: "10",
    notas: "",
    gananciaPct: 100,
    redondear: true,
    precioCambio: false,
  },
  {
    id: "4",
    nombre: "Gelatina de mosaico",
    venderPorPiezas: false,
    piezas: 1,
    items: [item("i12", "30", "g"), item("i9", "200", "g", true), item("i5", "2", "taza")],
    empaque: "15",
    gastosFijos: "5",
    notas: "",
    gananciaPct: 100,
    redondear: true,
    precioCambio: false,
  },
  {
    id: "5",
    nombre: "Conchas de vainilla",
    venderPorPiezas: true,
    piezas: 20,
    items: [item("i1", "500", "g"), item("i4", "100", "g"), item("i2", "2", "pza"), item("i3", "150", "g")],
    empaque: "1.50",
    gastosFijos: "15",
    notas: "",
    gananciaPct: 120,
    redondear: true,
    precioCambio: false,
  },
];

// Las piezas por kilo son estimaciones de ejemplo; las reales salen de la investigación (§16).
export const SEED_SUGERIDOS: SugeridoRow[] = [
  { nombre: "Huevo", unidadCompra: "kg", unidadHabitual: "pza", piezasPorKg: 16 },
  { nombre: "Limón", unidadCompra: "kg", unidadHabitual: "pza", piezasPorKg: 12 },
  { nombre: "Avena", unidadCompra: "kg", unidadHabitual: "g", piezasPorKg: null },
  { nombre: "Canela en polvo", unidadCompra: "g", unidadHabitual: "g", piezasPorKg: null },
  { nombre: "Extracto de vainilla", unidadCompra: "ml", unidadHabitual: "cdita", piezasPorKg: null },
  { nombre: "Grenetina", unidadCompra: "g", unidadHabitual: "g", piezasPorKg: null },
  { nombre: "Leche condensada", unidadCompra: "g", unidadHabitual: "g", piezasPorKg: null },
  { nombre: "Aceite vegetal", unidadCompra: "l", unidadHabitual: "taza", piezasPorKg: null },
];
