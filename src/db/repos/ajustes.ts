// Repositorio de Ajustes: una sola fila (id = 1) en la tabla settings, con los
// valores por defecto de las recetas y los datos del negocio. Cada parte se
// guarda por separado; las columnas de la otra conservan su valor.
import { eq } from "drizzle-orm";

import type { Business } from "@/contract/business";
import type { Settings } from "@/contract/settings";
import { aCentavos, aPesos } from "@/db/dinero";
import { ahora } from "@/db/ids";
import { settings } from "@/db/schema";

import type { Db } from "./tipos";

const FILA = 1;

export function ajustesRepo(db: Db) {
  const fila = () => db.select().from(settings).where(eq(settings.id, FILA)).get();

  // Crea la fila si no existe (el resto toma sus valores por defecto).
  const guardarColumnas = (columnas: Partial<typeof settings.$inferInsert>) => {
    const conFecha = { ...columnas, updatedAt: ahora() };
    db.insert(settings)
      .values({ id: FILA, ...conFecha })
      .onConflictDoUpdate({ target: settings.id, set: conFecha })
      .run();
  };

  return {
    // null = todavía no se han guardado.
    obtener(): Settings | null {
      const f = fila();
      if (!f) return null;
      return {
        gananciaPct: f.gananciaDefaultPct,
        gastosFijos: aPesos(f.gastosFijosCentavos),
        redondear: f.redondear,
      };
    },

    guardar(datos: Settings) {
      guardarColumnas({
        gananciaDefaultPct: datos.gananciaPct,
        gastosFijosCentavos: aCentavos(datos.gastosFijos),
        redondear: datos.redondear,
      });
    },

    // null = todavía no se han guardado.
    obtenerNegocio(): Business | null {
      const f = fila();
      if (!f) return null;
      return {
        nombreNegocio: f.nombreNegocio,
        contacto: f.contacto,
        redesSociales: f.redesSociales,
        zonaEntrega: f.zonaEntrega,
        horario: f.horario,
      };
    },

    guardarNegocio(datos: Business) {
      guardarColumnas(datos);
    },

    // Texto tal cual: el servicio decide si es una plantilla que existe.
    obtenerPlantilla(): string | null {
      return fila()?.plantillaFicha ?? null;
    },

    guardarPlantilla(plantilla: string) {
      guardarColumnas({ plantillaFicha: plantilla });
    },

    // Fechas ISO del recordatorio de respaldo (D56); null = nunca.
    obtenerRespaldo(): { ultimo: string | null; pospuestoHasta: string | null } {
      const f = fila();
      return { ultimo: f?.ultimoRespaldo ?? null, pospuestoHasta: f?.respaldoPospuestoHasta ?? null };
    },

    marcarRespaldo(fecha: string) {
      guardarColumnas({ ultimoRespaldo: fecha, respaldoPospuestoHasta: null });
    },

    posponerRecordatorio(hasta: string) {
      guardarColumnas({ respaldoPospuestoHasta: hasta });
    },
  };
}
