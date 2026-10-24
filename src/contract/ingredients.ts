// Forma de los datos de ingredientes que reciben y mandan las pantallas.
import { z } from "zod";

import { positiveDecimal, requiredMoney } from "./common";
import type { Money } from "./recipes";

// Unidades que se pueden usar en una línea de receta.
export const UNIDADES = ["g", "kg", "ml", "l", "taza", "cda", "cdita", "pza"] as const;
export type Unidad = (typeof UNIDADES)[number];

// Cómo se muestra cada unidad. El código ("l") es lo que se guarda; la etiqueta
// ("L") es solo para pantalla, así se puede cambiar sin tocar los datos.
export const UNIDAD_LABEL: Record<Unidad, string> = {
  g: "g",
  kg: "kg",
  ml: "ml",
  l: "L",
  taza: "taza",
  cda: "cda",
  cdita: "cdita",
  pza: "pza",
};

// Etiqueta según la cantidad: "1 taza", "2 tazas", "0.5 tazas". Las abreviaturas
// (g, ml, cda…) no cambian.
export const etiquetaUnidad = (cantidad: string, unidad: Unidad) =>
  unidad === "taza" && Number(cantidad) !== 1 ? "tazas" : UNIDAD_LABEL[unidad];

// Equivalencia que se muestra al usar una medida de cocina (D28).
export const EQUIVALENCIA_MEDIDA: Partial<Record<Unidad, string>> = {
  taza: "1 taza = 240 ml",
  cda: "1 cda = 15 ml",
  cdita: "1 cdita = 5 ml",
};

// Unidades en las que se compra un ingrediente (nadie compra "1 taza").
export const UNIDADES_COMPRA = ["g", "kg", "ml", "l", "pza"] as const;
export type UnidadCompra = (typeof UNIDADES_COMPRA)[number];

// Un ingrediente del catálogo del usuario — respuesta de api.listIngredients().
export interface IngredientListItem {
  id: string;
  nombre: string;
  unidadHabitual: Unidad; // unidad propuesta al agregarlo a una receta
  unidadesPermitidas: Unidad[]; // en qué unidades se puede usar en una receta (D28)
  piezasPorKg: number | null; // estimación para usar por pieza lo comprado por peso (D26)
  presentacion: string; // ya formateada, ej. "1 kg"
  precioPaquete: Money | null; // null = falta precio
  costoUnitario: string | null; // ya formateado, ej. "$0.022/g"; null = falta precio
  recetas: number; // en cuántas recetas se usa
}

// Detalle de un ingrediente (V7) — respuesta de api.getIngredient(id).
export interface IngredientDetail extends IngredientListItem {
  presentacionCantidad: string; // para precargar "Editar"
  unidadCompra: UnidadCompra;
  unidadesCompraPermitidas: UnidadCompra[]; // al editar, solo del mismo tipo (no romper recetas)
  precio: string | null; // pesos, para precargar el formulario
  notaPieza: string | null; // ej. "≈16 piezas por kilo · $3.00 por pieza (estimado)"
  usadoEn: { id: string; nombre: string }[];
}

// Editar ingrediente (V7) — entrada de api.updateIngredient(id, datos).
// Las piezas por kilo y el tipo de unidad no se editan.
export const updateIngredientSchema = z.object({
  nombre: z.string().trim().min(1, "Escribe el nombre del ingrediente"),
  presentacionCantidad: positiveDecimal("Escribe cuánto trae"),
  presentacionUnidad: z.enum(UNIDADES_COMPRA),
  precio: requiredMoney("Escribe el precio del paquete"),
});

export type UpdateIngredient = z.infer<typeof updateIngredientSchema>;

// Actualizar precios rápido (D55) — entrada de api.updateIngredientPrices(datos).
// Solo el precio del paquete; el paquete se cambia en el detalle.
export const updatePricesSchema = z.object({
  precios: z
    .array(z.object({ id: z.string().min(1), precio: requiredMoney("Escribe el precio del paquete") }))
    .min(1, "No hay precios que guardar"),
});

export type UpdatePrices = z.infer<typeof updatePricesSchema>;

export interface UpdatePricesResult {
  guardados: number; // precios que sí cambiaron
  recetasAfectadas: number; // recetas distintas marcadas con "precio cambió"
}

// Un ingrediente sugerido (semilla, sin precio) — api.listSuggestedIngredients().
export interface SuggestedIngredient {
  nombre: string;
  unidadCompra: UnidadCompra; // cómo se suele comprar
  unidadHabitual: Unidad; // cómo se suele usar en una receta
  piezasPorKg: number | null; // ej. huevo ≈ 16 (D26)
}

// Respuesta de api.findIngredientMatch(nombre).
export interface IngredientMatch {
  exacto: IngredientListItem | null; // ya existe con ese nombre: no se puede crear
  parecido: IngredientListItem | null; // nombre parecido: se avisa, sí se puede crear
}

// Ingrediente nuevo creado desde la receta (D22) — entrada de api.saveIngredient().
// Solo lo indispensable: nombre, presentación y precio (obligatorio, P19).
export const newIngredientSchema = z.object({
  nombre: z.string().trim().min(1, "Escribe el nombre del ingrediente"),
  presentacionCantidad: positiveDecimal("Escribe cuánto trae"),
  presentacionUnidad: z.enum(UNIDADES_COMPRA),
  precio: requiredMoney("Escribe el precio del paquete"), // pesos
  // Solo llega si se tomó de un sugerido (ej. huevo ≈ 16); no se captura a mano.
  piezasPorKg: z.number().positive().nullable(),
});

export type NewIngredient = z.infer<typeof newIngredientSchema>;
