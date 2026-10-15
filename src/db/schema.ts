// Tablas de la base local (ROADMAP §12.1). Si cambias algo aquí, corre
// `npx drizzle-kit generate` para crear la migración; nunca edites drizzle/ a mano.
//
// Convenciones:
// - id: UUID como texto. Fechas: texto ISO 8601.
// - Dinero: enteros en centavos (columnas *_centavos).
// - Cantidades decimales ("0.5" kg): texto, para no perder precisión.
import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

// Ruta relativa (no "@/"): drizzle-kit lee este archivo fuera de Metro.
import { UNIDADES, UNIDADES_COMPRA } from "../contract/ingredients";

const fechas = {
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
};

// Fila única (id = 1) con los valores por defecto de las recetas nuevas.
export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey(),
  nombreNegocio: text("nombre_negocio").notNull().default(""),
  contacto: text("contacto").notNull().default(""),
  moneda: text("moneda").notNull().default("MXN"),
  gananciaDefaultPct: integer("ganancia_default_pct").notNull().default(100),
  redondear: integer("redondear", { mode: "boolean" }).notNull().default(true),
  gastosFijosCentavos: integer("gastos_fijos_centavos").notNull().default(0),
  updatedAt: text("updated_at").notNull(),
});

export const ingredients = sqliteTable(
  "ingredients",
  {
    id: text("id").primaryKey(),
    ...fechas,
    nombre: text("nombre").notNull(),
    unidadCompra: text("unidad_compra", { enum: UNIDADES_COMPRA }).notNull(),
    cantidadPresentacion: text("cantidad_presentacion").notNull(),
    precioCompraCentavos: integer("precio_compra_centavos"), // null = falta precio
    piezasPorKg: real("piezas_por_kg"), // estimación, ej. huevo ≈ 16
    unidadHabitual: text("unidad_habitual", { enum: UNIDADES }).notNull(),
  },
  (t) => [index("ingredients_nombre_idx").on(t.nombre)],
);

// Cada precio que ha tenido un ingrediente (para mostrar tendencias más adelante).
export const ingredientPriceHistory = sqliteTable(
  "ingredient_price_history",
  {
    id: text("id").primaryKey(),
    ingredientId: text("ingredient_id")
      .notNull()
      .references(() => ingredients.id, { onDelete: "cascade" }),
    precioCompraCentavos: integer("precio_compra_centavos").notNull(),
    cantidadPresentacion: text("cantidad_presentacion").notNull(),
    unidadCompra: text("unidad_compra", { enum: UNIDADES_COMPRA }).notNull(),
    vigenteDesde: text("vigente_desde").notNull(),
  },
  (t) => [index("ingredient_price_history_ingredient_idx").on(t.ingredientId)],
);

export const recipes = sqliteTable(
  "recipes",
  {
    id: text("id").primaryKey(),
    ...fechas,
    nombre: text("nombre").notNull(),
    notas: text("notas").notNull().default(""),
    venderPorPiezas: integer("vender_por_piezas", { mode: "boolean" }).notNull().default(false),
    piezas: integer("piezas").notNull().default(1),
    empaqueCentavos: integer("empaque_centavos").notNull().default(0), // por pieza
    gastosFijosCentavos: integer("gastos_fijos_centavos").notNull().default(0),
    gananciaPct: integer("ganancia_pct").notNull(),
    redondear: integer("redondear", { mode: "boolean" }).notNull(),
    // true: un insumo cambió de precio y aún no se ve el Resultado (aviso en Home).
    precioCambio: integer("precio_cambio", { mode: "boolean" }).notNull().default(false),
  },
  (t) => [index("recipes_nombre_idx").on(t.nombre)],
);

export const recipeItems = sqliteTable(
  "recipe_items",
  {
    id: text("id").primaryKey(),
    recipeId: text("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    // Sin cascade: no se puede borrar un ingrediente que una receta usa.
    ingredientId: text("ingredient_id")
      .notNull()
      .references(() => ingredients.id),
    cantidad: text("cantidad").notNull(),
    unidad: text("unidad", { enum: UNIDADES }).notNull(),
    cobrarPaqueteCompleto: integer("cobrar_paquete_completo", { mode: "boolean" })
      .notNull()
      .default(false),
    orden: integer("orden").notNull(),
  },
  // Sin ingredientes repetidos en una receta.
  (t) => [uniqueIndex("recipe_items_recipe_ingredient_uq").on(t.recipeId, t.ingredientId)],
);

// Foto histórica del precio al guardar; el cálculo en vivo no depende de esto.
export const recipePriceSnapshots = sqliteTable(
  "recipe_price_snapshots",
  {
    id: text("id").primaryKey(),
    recipeId: text("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    costoTotalCentavos: integer("costo_total_centavos").notNull(),
    precioSugeridoCentavos: integer("precio_sugerido_centavos").notNull(),
    parametrosJson: text("parametros_json").notNull(),
    engineVersion: text("engine_version").notNull(),
    creadoEn: text("creado_en").notNull(),
  },
  (t) => [index("recipe_price_snapshots_recipe_idx").on(t.recipeId)],
);
