// Repositorio de ingredientes en SQLite. Solo lee y escribe: las reglas
// (nombres repetidos, si se puede borrar…) viven en los servicios.
import { count, eq, inArray } from "drizzle-orm";

import { aCentavos, aPesos } from "@/db/dinero";
import { ahora, nuevoId } from "@/db/ids";
import { ingredients, recipeItems, recipes } from "@/db/schema";

import type { CambioIngrediente, Db, Ingrediente, IngredienteNuevo } from "./tipos";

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

    crear(datos: IngredienteNuevo): Ingrediente {
      const id = nuevoId();
      const momento = ahora();
      db.insert(ingredients)
        .values({
          id,
          createdAt: momento,
          updatedAt: momento,
          nombre: datos.nombre,
          unidadCompra: datos.unidadCompra,
          cantidadPresentacion: datos.presentacionCantidad,
          precioCompraCentavos: datos.precio === null ? null : aCentavos(datos.precio),
          piezasPorKg: datos.piezasPorKg,
          unidadHabitual: datos.unidadHabitual,
        })
        .run();
      return { ...datos, id };
    },

    // Guarda los cambios. Si `cambioPrecio`, también marca el aviso en las
    // recetas que lo usan, todo junto. Devuelve cuántas recetas se marcaron.
    actualizar(id: string, cambio: CambioIngrediente, cambioPrecio: boolean): number {
      return db.transaction((tx) => {
        tx.update(ingredients)
          .set({
            nombre: cambio.nombre,
            cantidadPresentacion: cambio.presentacionCantidad,
            unidadCompra: cambio.unidadCompra,
            precioCompraCentavos: aCentavos(cambio.precio),
            updatedAt: ahora(),
          })
          .where(eq(ingredients.id, id))
          .run();
        if (!cambioPrecio) return 0;
        const usan = tx.select({ id: recipeItems.recipeId }).from(recipeItems).where(eq(recipeItems.ingredientId, id));
        return tx.update(recipes).set({ precioCambio: true }).where(inArray(recipes.id, usan)).run().changes;
      });
    },

    // Varios precios a la vez (D55), en una transacción. Marca el aviso en las
    // recetas que usan alguno y devuelve cuántas recetas distintas se marcaron.
    actualizarPrecios(cambios: { id: string; precio: string }[]): number {
      if (cambios.length === 0) return 0;
      return db.transaction((tx) => {
        const momento = ahora();
        for (const { id, precio } of cambios) {
          tx.update(ingredients)
            .set({ precioCompraCentavos: aCentavos(precio), updatedAt: momento })
            .where(eq(ingredients.id, id))
            .run();
        }
        const ids = cambios.map((c) => c.id);
        const usan = tx
          .select({ id: recipeItems.recipeId })
          .from(recipeItems)
          .where(inArray(recipeItems.ingredientId, ids));
        return tx.update(recipes).set({ precioCambio: true }).where(inArray(recipes.id, usan)).run().changes;
      });
    },

    borrar(id: string) {
      db.delete(ingredients).where(eq(ingredients.id, id)).run();
    },
  };
}
