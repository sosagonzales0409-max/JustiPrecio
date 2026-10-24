// Repositorio de fotos de producto (una por receta) en SQLite.
import { eq } from "drizzle-orm";

import { ahora } from "@/db/ids";
import { recipeImages } from "@/db/schema";

import type { Db, FotoReceta } from "./tipos";

export function imagenesRepo(db: Db) {
  return {
    obtener(recetaId: string): FotoReceta | null {
      const fila = db.select().from(recipeImages).where(eq(recipeImages.recipeId, recetaId)).get();
      return fila ? { recetaId, base64: fila.imagenBase64, ancho: fila.ancho, alto: fila.alto } : null;
    },

    // Si ya tenía foto, la reemplaza.
    guardar(foto: FotoReceta) {
      const datos = { imagenBase64: foto.base64, ancho: foto.ancho, alto: foto.alto, updatedAt: ahora() };
      db.insert(recipeImages)
        .values({ recipeId: foto.recetaId, ...datos })
        .onConflictDoUpdate({ target: recipeImages.recipeId, set: datos })
        .run();
    },

    borrar(recetaId: string) {
      db.delete(recipeImages).where(eq(recipeImages.recipeId, recetaId)).run();
    },
  };
}
