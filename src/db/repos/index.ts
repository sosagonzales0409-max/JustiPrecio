// Todos los repositorios sobre una misma conexión.
import { actividadRepo } from "./actividad";
import { ajustesRepo } from "./ajustes";
import { imagenesRepo } from "./imagenes";
import { ingredientesRepo } from "./ingredientes";
import { logoRepo } from "./logo";
import { recetasRepo } from "./recetas";
import type { Db } from "./tipos";

export function createRepos(db: Db) {
  return {
    ingredientes: ingredientesRepo(db),
    recetas: recetasRepo(db),
    imagenes: imagenesRepo(db),
    ajustes: ajustesRepo(db),
    logo: logoRepo(db),
    actividad: actividadRepo(db),
  };
}

export type Repos = ReturnType<typeof createRepos>;
