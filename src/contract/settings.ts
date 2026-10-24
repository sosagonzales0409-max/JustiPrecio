// Ajustes (V9) — api.getSettings() / api.updateSettings(). Valores por defecto
// de las recetas nuevas; los datos del negocio están en business.ts.
import { z } from "zod";

import { optionalMoney } from "./common";
import { gananciaPctSchema } from "./pricing";

export const settingsSchema = z.object({
  gananciaPct: gananciaPctSchema, // ganancia por defecto de las recetas nuevas
  gastosFijos: optionalMoney, // pesos; se precarga en el Paso 3 de las recetas nuevas
  redondear: z.boolean(), // redondeo por defecto de las recetas nuevas (D32)
});

export type Settings = z.infer<typeof settingsSchema>;
