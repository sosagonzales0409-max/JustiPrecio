// Repositorio de ingredientes en SQLite. Solo lee y escribe: las reglas
// (nombres repetidos, si se puede borrar…) viven en los servicios.
import { count, eq, inArray } from "drizzle-orm";

import { aCentavos, aPesos } from "@/db/dinero";
import { ahora, nuevoId } from "@/db/ids";
import { ingredientPriceHistory, ingredients, recipeItems, recipes } from "@/db/schema";

import type { CambioPrecio, Db, Ingrediente, IngredienteNuevo } from "./tipos";

type Fila = typeof ingredients.$inferSelect;

const aIngrediente = (f: Fila): Ingrediente => ({
  id: f.id,
  nombre: f.nombre,
  unidadCompra: f.unidadCompra,
  presentacionCantidad: f.cantidadPresentacion,
  precio: f.precioCompraCentavos === null ? null : aPesos(f.precioCompraCentavos),
  piezasPorKg: f.piezasPorKg,
  unidadHabitual: f.unidadHabitual,
});

export function ingredientesRepo(db: Db) {
  return {
    listar(): Ingrediente[] {
      return db.select().from(ingredients).all().map(aIngrediente);
    },

    obtener(id: string): Ingrediente | null {
      const fila = db.select().from(ingredients).where(eq(ingredients.id, id)).get();
      return fila ? aIngrediente(fila) : null;
    },

    // Solo los pedidos, ej. los de una receta.
    obtenerVarios(ids: string[]): Ingrediente[] {
      if (ids.length === 0) return [];
      return db.select().from(ingredients).where(inArray(ingredients.id, ids)).all().map(aIngrediente);
    },

    // En cuántas recetas se usa cada ingrediente (los que no se usan no aparecen).
    contarUsos(): Map<string, number> {
      const filas = db
        .select({ id: recipeItems.ingredientId, n: count() })
        .from(recipeItems)
        .groupBy(recipeItems.ingredientId)
        .all();
      return new Map(filas.map((f) => [f.id, f.n]));
    },

    // Si trae precio, también lo anota en el historial.
    crear(datos: IngredienteNuevo): Ingrediente {
      const id = nuevoId();
      const momento = ahora();
      const precio = datos.precio === null ? null : aCentavos(datos.precio);
      db.transaction((tx) => {
        tx.insert(ingredients)
          .values({
            id,
            createdAt: momento,
            updatedAt: momento,
            nombre: datos.nombre,
            unidadCompra: datos.unidadCompra,
            cantidadPresentacion: datos.presentacionCantidad,
            precioCompraCentavos: precio,
            piezasPorKg: datos.piezasPorKg,
            unidadHabitual: datos.unidadHabitual,
          })
          .run();
        if (precio !== null) {
          tx.insert(ingredientPriceHistory)
            .values({
              id: nuevoId(),
              ingredientId: id,
              precioCompraCentavos: precio,
              cantidadPresentacion: datos.presentacionCantidad,
              unidadCompra: datos.unidadCompra,
              vigenteDesde: momento,
            })
            .run();
        }
      });
      return { ...datos, id };
    },

    // Cambia el precio, lo anota en el historial y marca el aviso en las
    // recetas que lo usan, todo junto. Devuelve cuántas recetas se marcaron.
    actualizarPrecio(id: string, cambio: CambioPrecio): number {
      const momento = ahora();
      const precio = aCentavos(cambio.precio);
      return db.transaction((tx) => {
        tx.update(ingredients)
          .set({
            cantidadPresentacion: cambio.presentacionCantidad,
            unidadCompra: cambio.unidadCompra,
            precioCompraCentavos: precio,
            updatedAt: momento,
          })
          .where(eq(ingredients.id, id))
          .run();
        tx.insert(ingredientPriceHistory)
          .values({
            id: nuevoId(),
            ingredientId: id,
            precioCompraCentavos: precio,
            cantidadPresentacion: cambio.presentacionCantidad,
            unidadCompra: cambio.unidadCompra,
            vigenteDesde: momento,
          })
          .run();
        const usan = tx
          .select({ id: recipeItems.recipeId })
          .from(recipeItems)
          .where(eq(recipeItems.ingredientId, id));
        return tx.update(recipes).set({ precioCambio: true }).where(inArray(recipes.id, usan)).run().changes;
      });
    },

    // Su historial de precios se borra con él (cascade).
    borrar(id: string) {
      db.delete(ingredients).where(eq(ingredients.id, id)).run();
    },
  };
}
