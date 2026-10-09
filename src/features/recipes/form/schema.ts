import { z } from "zod";

import { UNIDADES } from "@/contract/ingredients";
import {
  recipeDraftBaseSchema,
  recipeItemSchema,
  validarPiezas,
  validarSinRepetidos,
} from "@/contract/recipes";

// El formulario guarda, además del borrador que se manda a BACK, datos que
// solo sirven para pintar cada línea (nombre y unidades que puede usar).
export const recipeFormItemSchema = recipeItemSchema.extend({
  nombre: z.string(),
  unidades: z.array(z.enum(UNIDADES)),
  piezasPorKg: z.number().nullable(),
});

export const recipeFormSchema = recipeDraftBaseSchema
  .extend({
    items: z.array(recipeFormItemSchema).min(1, "Agrega al menos un ingrediente"),
  })
  .superRefine(validarPiezas)
  .superRefine(validarSinRepetidos);

export type RecipeForm = z.infer<typeof recipeFormSchema>;
