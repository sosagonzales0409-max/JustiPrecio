CREATE TABLE `recipe_images` (
	`recipe_id` text PRIMARY KEY NOT NULL,
	`imagen_base64` text NOT NULL,
	`ancho` integer NOT NULL,
	`alto` integer NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`recipe_id`) REFERENCES `recipes`(`id`) ON UPDATE no action ON DELETE cascade
);
