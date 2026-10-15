// Todos los repositorios sobre una misma conexión.
import { ajustesRepo } from "./ajustes";
import { ingredientesRepo } from "./ingredientes";
import { recetasRepo } from "./recetas";
import type { Db } from "./tipos";

export function createRepos(db: Db) {
  return {
    ingredientes: ingredientesRepo(db),
    recetas: recetasRepo(db),
    ajustes: ajustesRepo(db),
  };
}

export type Repos = ReturnType<typeof createRepos>;
