// Tablas de la base local (DECISIONS §12.1). Si cambias algo aquí, corre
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

// Fila única (id = 1): datos del negocio (salen en la ficha de Compartir) y
// valores por defecto de las recetas nuevas.
export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey(),
  nombreNegocio: text("nombre_negocio").notNull().default(""),
  contacto: text("contacto").notNull().default(""), // WhatsApp o teléfono
  redesSociales: text("redes_sociales").notNull().default(""),
  zonaEntrega: text("zona_entrega").notNull().default(""),
  horario: text("horario").notNull().default(""),
  plantillaFicha: text("plantilla_ficha").notNull().default("fiesta"), // diseño de la ficha de Compartir
  moneda: text("moneda").notNull().default("MXN"),
  gananciaDefaultPct: integer("ganancia_default_pct").notNull().default(100),
  redondear: integer("redondear", { mode: "boolean" }).notNull().default(true),
  gastosFijosCentavos: integer("gastos_fijos_centavos").notNull().default(0),
  // Recordatorio de respaldo (D56): cuándo se hizo el último y hasta cuándo se pospuso el aviso.
  ultimoRespaldo: text("ultimo_respaldo"),
  respaldoPospuestoHasta: text("respaldo_pospuesto_hasta"),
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
    // "Tu precio" por pieza (o del entero); null = usa el sugerido (D54).
    precioPropioCentavos: integer("precio_propio_centavos"),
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
    cobrarPaqueteCompleto: integer("cobrar_paquete_completo", { mode: "boolean" }).notNull().default(false),
    orden: integer("orden").notNull(),
  },
  // Sin ingredientes repetidos en una receta.
  (t) => [uniqueIndex("recipe_items_recipe_ingredient_uq").on(t.recipeId, t.ingredientId)],
);

// Logo del negocio: una sola fila (id = 1), en base64 (JPEG). Aparte de
// settings para no cargarlo cada vez que se leen los Ajustes.
export const businessLogo = sqliteTable("business_logo", {
  id: integer("id").primaryKey(),
  imagenBase64: text("imagen_base64").notNull(),
  ancho: integer("ancho").notNull(),
  alto: integer("alto").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// Foto del producto: una por receta, reducida y en base64 (JPEG). Va en su
// propia tabla para que la lista de recetas no la cargue, y dentro de la BD
// para que viaje en el respaldo .db.
export const recipeImages = sqliteTable("recipe_images", {
  recipeId: text("recipe_id")
    .primaryKey()
    .references(() => recipes.id, { onDelete: "cascade" }),
  imagenBase64: text("imagen_base64").notNull(),
  ancho: integer("ancho").notNull(),
  alto: integer("alto").notNull(),
  updatedAt: text("updated_at").notNull(),
});
