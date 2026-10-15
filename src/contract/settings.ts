// Ajustes (V9) — api.getSettings() / api.updateSettings().
import { z } from "zod";

import { optionalMoney } from "./common";
import { gananciaPctSchema } from "./pricing";

export const settingsSchema = z.object({
  nombreNegocio: z.string().trim().max(60, "Máximo 60 caracteres"),
  contacto: z.string().trim().max(60, "Máximo 60 caracteres"),
  gananciaPct: gananciaPctSchema, // ganancia por defecto de las recetas nuevas
  gastosFijos: optionalMoney, // pesos; se precarga en el Paso 3 de las recetas nuevas
  redondear: z.boolean(), // redondeo por defecto de las recetas nuevas (D32)
});

export type Settings = z.infer<typeof settingsSchema>;
