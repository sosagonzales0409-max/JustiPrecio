// Qué adaptador atiende la ventanilla: las reglas locales sobre SQLite.
// En v2, aquí se elegiría el adaptador HTTP; las pantallas no cambian.
import { db } from "@/db/client";
import { createRepos } from "@/db/repos";
import { borrarAntesDeImportar } from "@/db/respaldo";
import { proStatusStore } from "@/features/suscripcion/revenuecat";
import { borrarTodo, cargarEjemplos } from "@/seed/ejemplos";

import type { ApiClient } from "./client";
import { createLocalApi } from "./local/servicios";

export const api: ApiClient = createLocalApi(createRepos(db), {
  isPro: () => proStatusStore.getSnapshot().isPro,
});

// Solo para la sección "Desarrollo" de Ajustes (__DEV__). No es parte de
// ApiClient: en la app publicada no existe.
export const desarrollo = {
  cargarEjemplos: async () => cargarEjemplos(db),
  // También se va el "antes" de la última importación: si no, "Volver a tus
  // datos" ofrecería lo que se acaba de borrar a propósito.
  borrarTodo: async () => {
    borrarTodo(db);
    borrarAntesDeImportar();
  },
};

// Claves de caché de TanStack Query: cada pantalla pide lo suyo (R2).
export const queryKeys = {
  recipes: ["recipes"] as const,
  // Dentro de "recipes": cada cambio en las recetas lo vuelve a revisar.
  backup: ["recipes", "backup"] as const,
  recipe: (id: string) => ["recipes", "detail", id] as const,
  recipeCost: (items: unknown) => ["recipes", "cost-preview", items] as const,
  pricing: (id: string) => ["pricing", id] as const,
  // Dentro de "pricing": si cambia un precio, la ficha también se vuelve a pedir.
  shareCard: (id: string) => ["pricing", id, "share"] as const,
  // Fuera de "recipes": la foto pesa y no cambia cuando cambia la lista.
  recipeImage: (id: string) => ["recipe-image", id] as const,
  preview: (id: string, opciones: unknown) => ["pricing", id, "preview", opciones] as const,
  // Dentro de "pricing": si cambia un precio o una receta, el plan se vuelve a pedir.
  purchasePlan: (recetas: unknown) => ["pricing", "purchase-plan", recetas] as const,
  ingredients: ["ingredients"] as const,
  ingredient: (id: string) => ["ingredients", "detail", id] as const,
  suggested: ["ingredients", "suggested"] as const,
  ingredientMatch: (nombre: string) => ["ingredients", "match", nombre] as const,
  settings: ["settings"] as const,
  business: ["business"] as const,
  logo: ["business", "logo"] as const,
};
