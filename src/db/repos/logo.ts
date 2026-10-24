// Repositorio del logo del negocio: una sola fila (id = 1).
import { eq } from "drizzle-orm";

import { ahora } from "@/db/ids";
import { businessLogo } from "@/db/schema";

import type { Db, Imagen } from "./tipos";

const FILA = 1;

export function logoRepo(db: Db) {
  return {
    obtener(): Imagen | null {
      const f = db.select().from(businessLogo).where(eq(businessLogo.id, FILA)).get();
      return f ? { base64: f.imagenBase64, ancho: f.ancho, alto: f.alto } : null;
    },

    // Si ya había logo, lo reemplaza.
    guardar(logo: Imagen) {
      const datos = { imagenBase64: logo.base64, ancho: logo.ancho, alto: logo.alto, updatedAt: ahora() };
      db.insert(businessLogo)
        .values({ id: FILA, ...datos })
        .onConflictDoUpdate({ target: businessLogo.id, set: datos })
        .run();
    },

    borrar() {
      db.delete(businessLogo).run();
    },
  };
}
