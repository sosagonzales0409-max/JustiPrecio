// Tipos que comparten los repositorios y los servicios.
// El dinero viaja en pesos como string ("65.50"); los repositorios lo
// convierten a centavos al guardar (D20).
import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";

import type { Unidad, UnidadCompra } from "@/contract/ingredients";
import type { PricingOptions } from "@/contract/pricing";
import type { RecipeItem } from "@/contract/recipes";
import type * as schema from "@/db/schema";

// Cualquier conexión de Drizzle a SQLite: expo-sqlite en la app,
// better-sqlite3 en las pruebas.
export type Db = BaseSQLiteDatabase<"sync", any, typeof schema>;

export interface Ingrediente {
  id: string;
  nombre: string;
  unidadCompra: UnidadCompra;
  presentacionCantidad: string;
  precio: string | null; // precio del paquete en pesos; null = falta precio
  piezasPorKg: number | null;
  unidadHabitual: Unidad;
}

export type IngredienteNuevo = Omit<Ingrediente, "id">;

export interface CambioPrecio {
  presentacionCantidad: string;
  unidadCompra: UnidadCompra;
  precio: string;
}

export interface Receta extends PricingOptions {
  id: string;
  nombre: string;
  venderPorPiezas: boolean;
  piezas: number;
  items: RecipeItem[]; // en orden
  empaque: string; // pesos por pieza
  gastosFijos: string; // pesos por receta
  notas: string;
  precioCambio: boolean; // un insumo cambió de precio y aún no se ve el Resultado
}

export type RecetaNueva = Omit<Receta, "id" | "precioCambio">;
// Lo que cambia al editar: la ganancia y el redondeo se guardan aparte.
export type CambioReceta = Omit<RecetaNueva, keyof PricingOptions>;

// Foto del precio de una receta en un momento dado (historial).
export interface FotoPrecio {
  recetaId: string;
  costoTotal: string; // pesos
  precioSugerido: string; // pesos, precio de todo el lote
  parametros: Record<string, unknown>;
  engineVersion: string;
}
