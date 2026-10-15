// Qué adaptador atiende la ventanilla: las reglas locales sobre SQLite.
// En v2, aquí se elegiría el adaptador HTTP; las pantallas no cambian.
import { db } from "@/db/client";
import { createRepos } from "@/db/repos";
import { borrarTodo, cargarEjemplos } from "@/seed/ejemplos";

import type { ApiClient } from "./client";
import { createLocalApi } from "./local/servicios";

export const api: ApiClient = createLocalApi(createRepos(db));

// Solo para la sección "Desarrollo" de Ajustes (__DEV__). No es parte de
// ApiClient: en la app publicada no existe.
export const desarrollo = {
  cargarEjemplos: async () => cargarEjemplos(db),
  borrarTodo: async () => borrarTodo(db),
};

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
