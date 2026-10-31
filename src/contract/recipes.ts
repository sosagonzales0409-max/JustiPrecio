// Forma de los datos que reciben las pantallas de recetas. Los montos llegan
// ya calculados y formateados (R3): la UI solo los pinta.
import { z } from "zod";

import { optionalMoney, positiveDecimal } from "./common";
import { UNIDADES } from "./ingredients";

// Sin Pro se pueden tener hasta 10 recetas (D59). Importar un respaldo con más
// sí se permite; lo que no se puede es crear o duplicar.
export const FREE_RECIPE_LIMIT = 10;

// api.saveRecipe() y api.duplicateRecipe() lo lanzan al pasar el límite.
export class RecipeLimitError extends Error {
  constructor() {
    super(`Llegaste a ${FREE_RECIPE_LIMIT} recetas. Hazte Pro para tener más.`);
    this.name = "RecipeLimitError";
  }
}

export interface Money {
  amount: string; // decimal como string, ej. "560.00"
  currency: "MXN";
  display: string; // ya formateado, ej. "$560.00"
}

// Un renglón de la lista de Home (V2) — respuesta de api.listRecipes().
export interface RecipeListItem {
  id: string;
  nombre: string;
  venderPorPiezas: boolean;
  piezas: number;
  costo: Money; // costo total del lote
  precio: Money; // precio de cada pieza (o del entero)
  faltantes: string[]; // nombres de ingredientes sin precio
  precioCambio: boolean; // algún insumo cambió de precio desde la última revisión
  pierde: boolean; // "tu precio" no cubre el costo (D54)
}

// Una línea de ingrediente del borrador.
export const recipeItemSchema = z.object({
  ingredienteId: z.string(),
  cantidad: positiveDecimal("Escribe la cantidad"),
  unidad: z.enum(UNIDADES),
  // true: la línea cuesta los paquetes completos que se abren, porque el sobrante se desperdicia (D29)
  paqueteCompleto: z.boolean(),
});

// Campos del borrador de receta que manda Nueva/Editar receta (V3) a api.saveRecipe().
// Sin las reglas entre campos, para poder extenderlo (ver recipeDraftSchema).
export const recipeDraftBaseSchema = z.object({
  nombre: z.string().trim().min(1, "Escribe el nombre de la receta"),
  // false: se vende entero (piezas = 1) · true: por piezas (piezas ≥ 2) (D38)
  venderPorPiezas: z.boolean(),
  piezas: z.number().int().min(1),
  items: z.array(recipeItemSchema).min(1, "Agrega al menos un ingrediente"),
  empaque: optionalMoney, // pesos por pieza; se multiplica por las piezas (D39)
  gastosFijos: optionalMoney, // pesos por receta: luz, gas, agua… (D23)
  notas: z.string().trim().max(500, "Máximo 500 caracteres"),
});

// Reglas entre campos; se aplican al borrador y al formulario.
export function validarPiezas(draft: { venderPorPiezas: boolean; piezas: number }, ctx: z.RefinementCtx) {
  if (draft.venderPorPiezas && draft.piezas < 2) {
    ctx.addIssue({ code: "custom", path: ["piezas"], message: "Para vender por piezas elige al menos 2" });
  }
  if (!draft.venderPorPiezas && draft.piezas !== 1) {
    ctx.addIssue({ code: "custom", path: ["piezas"], message: "Si se vende entero, es 1 pieza" });
  }
}

// Un ingrediente solo puede aparecer una vez en la receta.
export function validarSinRepetidos(draft: { items: { ingredienteId: string }[] }, ctx: z.RefinementCtx) {
  const ids = draft.items.map((it) => it.ingredienteId);
  if (new Set(ids).size !== ids.length) {
    ctx.addIssue({ code: "custom", path: ["items"], message: "Un ingrediente está repetido" });
  }
}

// El mismo esquema valida el formulario y, después, la entrada en BACK.
export const recipeDraftSchema = recipeDraftBaseSchema.superRefine(validarPiezas).superRefine(validarSinRepetidos);

export type RecipeItem = z.infer<typeof recipeItemSchema>;
export type RecipeDraft = z.infer<typeof recipeDraftSchema>;

// Receta para editar (V3 en modo edición) — respuesta de api.getRecipe(id).
// Cada línea trae además lo necesario para pintarla.
export interface RecipeEditable extends Omit<RecipeDraft, "items"> {
  items: (RecipeItem & {
    nombre: string;
    unidades: (typeof UNIDADES)[number][];
    piezasPorKg: number | null;
  })[];
}

// Costos en vivo del Paso 2 — respuesta de api.previewRecipeCost(items).
export interface RecipeCostPreview {
  costos: (Money | null)[]; // por línea, en el mismo orden; null = sin precio o cantidad incompleta
  costoIngredientes: Money; // suma de las líneas con costo
  faltantes: string[]; // ingredientes sin precio
}
