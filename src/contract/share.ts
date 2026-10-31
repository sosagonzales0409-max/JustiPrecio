// Imágenes (foto del producto y logo del negocio) y ficha para compartir (V11).
import { z } from "zod";

// ~1.5 MB de texto: una foto de 1024 px en JPEG queda muy por debajo.
const MAX_BASE64 = 2_000_000;

// Imagen ya reducida en el teléfono — entrada de api.saveRecipeImage() y api.saveLogo().
export const newImageSchema = z.object({
  base64: z.string().min(1).max(MAX_BASE64, "La imagen es demasiado grande"), // JPEG, sin "data:"
  ancho: z.number().int().positive(),
  alto: z.number().int().positive(),
});

export type NewImage = z.infer<typeof newImageSchema>;

// Imagen guardada, lista para <Image source={{ uri }} />.
export interface StoredImage {
  uri: string; // data:image/jpeg;base64,…
  ancho: number;
  alto: number;
}

// Diseños de la ficha. El primero es el de siempre hasta que se elija otro
// (Fiesta: la gratis; también es el orden de los chips en Compartir).
export const PLANTILLAS_FICHA = ["fiesta", "vitrina", "etiqueta"] as const;
export type PlantillaFicha = (typeof PLANTILLAS_FICHA)[number];
export const plantillaFichaSchema = z.enum(PLANTILLAS_FICHA);

// Textos de la ficha — respuesta de api.getShareCard(id). Nombre y precio
// siempre van; lo demás es null si no aplica o no está en "Mi negocio".
export interface ShareCard {
  plantilla: PlantillaFicha; // la última que se eligió (se recuerda en "Mi negocio")
  nombre: string;
  precio: string; // ya formateado, ej. "$47"
  detalle: string | null; // "por pieza" si se vende por piezas
  negocio: string | null;
  contacto: string | null;
  redesSociales: string | null;
  zonaEntrega: string | null;
  horario: string | null;
}
