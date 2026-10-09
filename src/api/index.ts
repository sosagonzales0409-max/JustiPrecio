// Qué adaptador atiende la ventanilla. Cuando exista SQLite, solo cambia esta línea.
import type { ApiClient } from "./client";
import { createMemoryApi } from "./memory/memory-api";

// true: la app arranca con recetas e ingredientes de ejemplo · false: arranca en blanco.
const DATOS_DE_EJEMPLO = false;

export const api: ApiClient = createMemoryApi({
  datosDeEjemplo: DATOS_DE_EJEMPLO,
});

// Claves de caché de TanStack Query: cada pantalla pide lo suyo (R2).
export const queryKeys = {
  recipes: ["recipes"] as const,
  recipe: (id: string) => ["recipes", "detail", id] as const,
  recipeCost: (items: unknown) => ["recipes", "cost-preview", items] as const,
  pricing: (id: string) => ["pricing", id] as const,
  preview: (id: string, gananciaPct: number, redondear: boolean) =>
    ["pricing", id, "preview", gananciaPct, redondear] as const,
  ingredients: ["ingredients"] as const,
  ingredient: (id: string) => ["ingredients", "detail", id] as const,
  suggested: ["ingredients", "suggested"] as const,
  ingredientMatch: (nombre: string) =>
    ["ingredients", "match", nombre] as const,
  settings: ["settings"] as const,
};
