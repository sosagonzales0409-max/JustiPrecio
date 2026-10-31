CREATE TABLE `business_logo` (
	`id` integer PRIMARY KEY NOT NULL,
	`imagen_base64` text NOT NULL,
	`ancho` integer NOT NULL,
	`alto` integer NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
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
CREATE TABLE `recipe_images` (
	`recipe_id` text PRIMARY KEY NOT NULL,
	`imagen_base64` text NOT NULL,
	`ancho` integer NOT NULL,
	`alto` integer NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`recipe_id`) REFERENCES `recipes`(`id`) ON UPDATE no action ON DELETE cascade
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
	`precio_propio_centavos` integer,
	`precio_cambio` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE INDEX `recipes_nombre_idx` ON `recipes` (`nombre`);--> statement-breakpoint
CREATE TABLE `settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`nombre_negocio` text DEFAULT '' NOT NULL,
	`contacto` text DEFAULT '' NOT NULL,
	`redes_sociales` text DEFAULT '' NOT NULL,
	`zona_entrega` text DEFAULT '' NOT NULL,
	`horario` text DEFAULT '' NOT NULL,
	`plantilla_ficha` text DEFAULT 'fiesta' NOT NULL,
	`moneda` text DEFAULT 'MXN' NOT NULL,
	`ganancia_default_pct` integer DEFAULT 100 NOT NULL,
	`redondear` integer DEFAULT true NOT NULL,
	`gastos_fijos_centavos` integer DEFAULT 0 NOT NULL,
	`ultimo_respaldo` text,
	`respaldo_pospuesto_hasta` text,
	`updated_at` text NOT NULL
);
