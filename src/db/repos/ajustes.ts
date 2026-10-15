// Repositorio de Ajustes: una sola fila (id = 1) en la tabla settings.
import { eq } from "drizzle-orm";

import type { Settings } from "@/contract/settings";
import { aCentavos, aPesos } from "@/db/dinero";
import { ahora } from "@/db/ids";
import { settings } from "@/db/schema";

import type { Db } from "./tipos";

const FILA = 1;

export function ajustesRepo(db: Db) {
  return {
    // null = todavía no se han guardado.
    obtener(): Settings | null {
      const f = db.select().from(settings).where(eq(settings.id, FILA)).get();
      if (!f) return null;
      return {
        nombreNegocio: f.nombreNegocio,
        contacto: f.contacto,
        gananciaPct: f.gananciaDefaultPct,
        gastosFijos: aPesos(f.gastosFijosCentavos),
        redondear: f.redondear,
      };
    },

    guardar(datos: Settings) {
      const columnas = {
        nombreNegocio: datos.nombreNegocio,
        contacto: datos.contacto,
        gananciaDefaultPct: datos.gananciaPct,
        gastosFijosCentavos: aCentavos(datos.gastosFijos),
        redondear: datos.redondear,
        updatedAt: ahora(),
      };
      db.insert(settings)
        .values({ id: FILA, ...columnas })
        .onConflictDoUpdate({ target: settings.id, set: columnas })
        .run();
    },
  };
}
