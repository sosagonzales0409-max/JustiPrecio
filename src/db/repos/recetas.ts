// Repositorio de recetas (con sus líneas de ingredientes) en SQLite.
import { asc, eq } from "drizzle-orm";

import type { PricingOptions } from "@/contract/pricing";
import type { RecipeItem } from "@/contract/recipes";
import { aCentavos, aPesos } from "@/db/dinero";
import { ahora, nuevoId } from "@/db/ids";
import { recipeItems, recipes } from "@/db/schema";

import type { CambioReceta, Db, Receta, RecetaNueva } from "./tipos";

type FilaReceta = typeof recipes.$inferSelect;
type FilaItem = typeof recipeItems.$inferSelect;

const aItem = (f: FilaItem): RecipeItem => ({
  ingredienteId: f.ingredientId,
  cantidad: f.cantidad,
  unidad: f.unidad,
  paqueteCompleto: f.cobrarPaqueteCompleto,
});

const aReceta = (f: FilaReceta, items: FilaItem[]): Receta => ({
  id: f.id,
  nombre: f.nombre,
  venderPorPiezas: f.venderPorPiezas,
  piezas: f.piezas,
  items: items.map(aItem),
  empaque: aPesos(f.empaqueCentavos),
  gastosFijos: aPesos(f.gastosFijosCentavos),
  notas: f.notas,
  gananciaPct: f.gananciaPct,
  redondear: f.redondear,
  precioPropio: f.precioPropioCentavos === null ? null : aPesos(f.precioPropioCentavos),
  precioCambio: f.precioCambio,
});

// Columnas de la receta que se escriben al crear y al editar.
const columnas = (datos: CambioReceta) => ({
  nombre: datos.nombre,
  venderPorPiezas: datos.venderPorPiezas,
  piezas: datos.piezas,
  empaqueCentavos: aCentavos(datos.empaque),
  gastosFijosCentavos: aCentavos(datos.gastosFijos),
  notas: datos.notas,
});

// Columnas que se eligen en Resultado: ganancia, redondeo y "tu precio".
const opcionesVenta = (opciones: PricingOptions) => ({
  gananciaPct: opciones.gananciaPct,
  redondear: opciones.redondear,
  precioPropioCentavos: opciones.precioPropio === null ? null : aCentavos(opciones.precioPropio),
});

const filasItems = (recetaId: string, items: RecipeItem[]) =>
  items.map((it, orden) => ({
    id: nuevoId(),
    recipeId: recetaId,
    ingredientId: it.ingredienteId,
    cantidad: it.cantidad,
    unidad: it.unidad,
    cobrarPaqueteCompleto: it.paqueteCompleto,
    orden,
  }));

export function recetasRepo(db: Db) {
  const itemsDe = (recetaId?: string) =>
    db
      .select()
      .from(recipeItems)
      .where(recetaId ? eq(recipeItems.recipeId, recetaId) : undefined)
      .orderBy(asc(recipeItems.orden))
      .all();

  return {
    listar(): Receta[] {
      const filas = db.select().from(recipes).orderBy(asc(recipes.createdAt)).all();
      const items = itemsDe();
      return filas.map((f) =>
        aReceta(
          f,
          items.filter((it) => it.recipeId === f.id),
        ),
      );
    },

    obtener(id: string): Receta | null {
      const fila = db.select().from(recipes).where(eq(recipes.id, id)).get();
      return fila ? aReceta(fila, itemsDe(id)) : null;
    },

    // Recetas que usan un ingrediente (id y nombre, sin sus líneas).
    queUsan(ingredienteId: string): { id: string; nombre: string }[] {
      return db
        .select({ id: recipes.id, nombre: recipes.nombre })
        .from(recipes)
        .innerJoin(recipeItems, eq(recipeItems.recipeId, recipes.id))
        .where(eq(recipeItems.ingredientId, ingredienteId))
        .orderBy(asc(recipes.createdAt))
        .all();
    },

    crear(datos: RecetaNueva): { id: string } {
      const id = nuevoId();
      const momento = ahora();
      db.transaction((tx) => {
        tx.insert(recipes)
          .values({
            id,
            createdAt: momento,
            updatedAt: momento,
            ...columnas(datos),
            ...opcionesVenta(datos),
          })
          .run();
        tx.insert(recipeItems).values(filasItems(id, datos.items)).run();
      });
      return { id };
    },

    // Las líneas se reemplazan completas: se borran y se vuelven a insertar.
    actualizar(id: string, cambio: CambioReceta) {
      db.transaction((tx) => {
        tx.update(recipes)
          .set({ ...columnas(cambio), updatedAt: ahora() })
          .where(eq(recipes.id, id))
          .run();
        tx.delete(recipeItems).where(eq(recipeItems.recipeId, id)).run();
        tx.insert(recipeItems).values(filasItems(id, cambio.items)).run();
      });
    },

    // Sus líneas y su foto se borran en cascada; los ingredientes se quedan.
    borrar(id: string) {
      db.delete(recipes).where(eq(recipes.id, id)).run();
    },

    guardarOpcionesVenta(id: string, opciones: PricingOptions) {
      db.update(recipes)
        .set({ ...opcionesVenta(opciones), updatedAt: ahora() })
        .where(eq(recipes.id, id))
        .run();
    },

    // Ver el Resultado quita el aviso "precio de insumo cambió".
    marcarPrecioRevisado(id: string) {
      db.update(recipes).set({ precioCambio: false }).where(eq(recipes.id, id)).run();
    },
  };
}
