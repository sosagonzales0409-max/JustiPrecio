// Cuándo se capturó el primer dato y cuándo cambió el último, para el
// recordatorio de respaldo (D56). Cuentan recetas, ingredientes y fotos; los
// Ajustes no, porque anotar la fecha del respaldo también los modifica.
import { max, min } from "drizzle-orm";

import { ingredients, recipeImages, recipes } from "@/db/schema";

import type { Db } from "./tipos";

export function actividadRepo(db: Db) {
  return {
    // Fechas ISO (se comparan como texto); null si no hay datos.
    fechas(): { primera: string | null; ultima: string | null } {
      const r = db
        .select({ primera: min(recipes.createdAt), ultima: max(recipes.updatedAt) })
        .from(recipes)
        .get();
      const i = db
        .select({ primera: min(ingredients.createdAt), ultima: max(ingredients.updatedAt) })
        .from(ingredients)
        .get();
      const f = db
        .select({ ultima: max(recipeImages.updatedAt) })
        .from(recipeImages)
        .get();

      const presentes = (fechas: (string | null | undefined)[]) => fechas.filter((x): x is string => !!x).sort();
      const primeras = presentes([r?.primera, i?.primera]);
      const ultimas = presentes([r?.ultima, i?.ultima, f?.ultima]);
      return { primera: primeras[0] ?? null, ultima: ultimas[ultimas.length - 1] ?? null };
    },
  };
}
