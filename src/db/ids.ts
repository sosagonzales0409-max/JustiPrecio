// Ids de las filas (UUID) y fecha actual para las columnas *_at.
import { randomUUID } from "expo-crypto";

export const nuevoId = () => randomUUID();

export const ahora = () => new Date().toISOString();
