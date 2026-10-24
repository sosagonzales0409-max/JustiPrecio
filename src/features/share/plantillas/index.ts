// Plantillas de la ficha de Compartir. Para agregar una: su componente aquí y
// su clave en PLANTILLAS_FICHA (src/contract/share.ts).
import type { ComponentType } from "react";

import type { PlantillaFicha } from "@/contract/share";

import { FichaEtiqueta } from "./etiqueta";
import { FichaFiesta } from "./fiesta";
import type { FichaProps } from "./tipos";
import { FichaVitrina } from "./vitrina";

export const PLANTILLAS: Record<PlantillaFicha, { nombre: string; Ficha: ComponentType<FichaProps> }> = {
  vitrina: { nombre: "Vitrina", Ficha: FichaVitrina },
  fiesta: { nombre: "Fiesta", Ficha: FichaFiesta },
  etiqueta: { nombre: "Etiqueta", Ficha: FichaEtiqueta },
};
