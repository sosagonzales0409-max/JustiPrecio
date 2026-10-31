// Plantillas de la ficha de Compartir. Para agregar una: su componente aquí y
// su clave en PLANTILLAS_FICHA (src/contract/share.ts).
import type { ComponentType } from "react";

import type { PlantillaFicha } from "@/contract/share";

import { FichaEtiqueta } from "./etiqueta";
import { FichaFiesta } from "./fiesta";
import type { FichaProps } from "./tipos";
import { FichaVitrina } from "./vitrina";

type Plantilla = {
  nombre: string;
  Ficha: ComponentType<FichaProps>;
  isPro: boolean; // sin Pro lleva candado (D61)
};

export const PLANTILLAS: Record<PlantillaFicha, Plantilla> = {
  vitrina: { nombre: "Vitrina", Ficha: FichaVitrina, isPro: true },
  fiesta: { nombre: "Fiesta", Ficha: FichaFiesta, isPro: false },
  etiqueta: { nombre: "Etiqueta", Ficha: FichaEtiqueta, isPro: true },
};

// La que se usa sin Pro.
export const PLANTILLA_GRATIS: PlantillaFicha = "fiesta";
