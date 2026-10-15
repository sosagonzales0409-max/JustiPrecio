CREATE TABLE `ingredient_price_history` (
	`id` text PRIMARY KEY NOT NULL,
	`ingredient_id` text NOT NULL,
	`precio_compra_centavos` integer NOT NULL,
	`cantidad_presentacion` text NOT NULL,
	`unidad_compra` text NOT NULL,
	`vigente_desde` text NOT NULL,
	FOREIGN KEY (`ingredient_id`) REFERENCES `ingredients`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ingredient_price_history_ingredient_idx` ON `ingredient_price_history` (`ingredient_id`);--> statement-breakpoint
CREATE TABLE `ingredients` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`nombre` text NOT NULL,
	`unidad_compra` text NOT NULL,
	`cantidad_presentacion` text NOT NULL,
	`precio_compra_centavos` integer,
	`piezas_por_kg` real,
	`unidad_habitual` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `ingredients_nombre_idx` ON `ingredients` (`nombre`);--> statement-breakpoint
CREATE TABLE `meta` (
	`clave` text PRIMARY KEY NOT NULL,
	`valor` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `recipe_items` (
	`id` text PRIMARY KEY NOT NULL,
	`recipe_id` text NOT NULL,
	`ingredient_id` text NOT NULL,
	`cantidad` text NOT NULL,
	`unidad` text NOT NULL,
	`cobrar_paquete_completo` integer DEFAULT false NOT NULL,
	`orden` integer NOT NULL,
	FOREIGN KEY (`recipe_id`) REFERENCES `recipes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`ingredient_id`) REFERENCES `ingredients`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `recipe_items_recipe_ingredient_uq` ON `recipe_items` (`recipe_id`,`ingredient_id`);--> statement-breakpoint
CREATE TABLE `recipe_price_snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`recipe_id` text NOT NULL,
	`costo_total_centavos` integer NOT NULL,
	`precio_sugerido_centavos` integer NOT NULL,
	`parametros_json` text NOT NULL,
	`engine_version` text NOT NULL,
	`creado_en` text NOT NULL,
	FOREIGN KEY (`recipe_id`) REFERENCES `recipes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `recipe_price_snapshots_recipe_idx` ON `recipe_price_snapshots` (`recipe_id`);--> statement-breakpoint
CREATE TABLE `recipes` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`nombre` text NOT NULL,
	`notas` text DEFAULT '' NOT NULL,
	`vender_por_piezas` integer DEFAULT false NOT NULL,
	`piezas` integer DEFAULT 1 NOT NULL,
	`empaque_centavos` integer DEFAULT 0 NOT NULL,
	`gastos_fijos_centavos` integer DEFAULT 0 NOT NULL,
	`ganancia_pct` integer NOT NULL,
	`redondear` integer NOT NULL,
	`precio_cambio` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE INDEX `recipes_nombre_idx` ON `recipes` (`nombre`);--> statement-breakpoint
CREATE TABLE `settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`nombre_negocio` text DEFAULT '' NOT NULL,
	`contacto` text DEFAULT '' NOT NULL,
	`moneda` text DEFAULT 'MXN' NOT NULL,
	`ganancia_default_pct` integer DEFAULT 100 NOT NULL,
	`redondear` integer DEFAULT true NOT NULL,
	`gastos_fijos_centavos` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL
);
