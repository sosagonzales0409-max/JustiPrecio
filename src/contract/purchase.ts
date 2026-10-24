// Plan de compras (V12, D52): api.getPurchasePlan(entrada). Todo llega
// calculado y escrito (R3): la pantalla solo lo pinta.
import { z } from "zod";

import type { Money } from "./recipes";

// Tope del contador "Veces" de cada receta.
export const VECES_MAX = 99;

// Entrada: las recetas elegidas y cuántas veces se hace cada una.
export const purchasePlanRequestSchema = z.object({
  recetas: z
    .array(
      z.object({
        id: z.string().min(1),
        veces: z.number().int().min(1).max(VECES_MAX),
      }),
    )
    .min(1, "Elige al menos una receta"),
});

export type PurchasePlanRequest = z.infer<typeof purchasePlanRequestSchema>;

// Un ingrediente del plan, sumado entre todas las recetas.
export interface PurchaseLine {
  ingredienteId: string;
  nombre: string;
  necesitas: string; // ej. "700 g", "1.25 kg", "8 pza (≈500 g)"
  comprar: string; // ej. "1 paquete de 1 kg", "2 paquetes de 225 g"
  sobra: string | null; // ej. "300 g"; null = no sobra nada
  costo: Money | null; // null = falta precio
}

export interface PurchasePlan {
  lineas: PurchaseLine[]; // por nombre
  total: Money; // suma de las líneas con precio
  completo: boolean; // false si a algún ingrediente le falta precio
  faltantes: string[]; // nombres sin precio
}
