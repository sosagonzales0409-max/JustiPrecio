CREATE TABLE `business_logo` (
	`id` integer PRIMARY KEY NOT NULL,
	`imagen_base64` text NOT NULL,
	`ancho` integer NOT NULL,
	`alto` integer NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `settings` ADD `redes_sociales` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `settings` ADD `zona_entrega` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `settings` ADD `horario` text DEFAULT '' NOT NULL;