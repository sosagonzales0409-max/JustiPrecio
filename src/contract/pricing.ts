// Respuesta de la pantalla Resultado (V5): api.getPricing(id) y
// api.previewPricing(id, opciones). Todo llega calculado y formateado (R3).
import { z } from "zod";

import type { Money } from "./recipes";

// Tope de la ganancia que se puede escribir en "Otro".
export const GANANCIA_MAX = 1000;

export const gananciaPctSchema = z.number().int().min(0).max(GANANCIA_MAX);

// Entrada de api.previewPricing / api.saveSaleOptions.
export const pricingOptionsSchema = z.object({
  gananciaPct: gananciaPctSchema,
  redondear: z.boolean(),
});

export interface PricingLine {
  nombre: string;
  cantidad: string; // ya formateada, ej. "250 g"
  costo: Money | null; // null = falta precio
}

export interface PricingOptions {
  gananciaPct: number; // ej. 150
  redondear: boolean;
}

export interface RecipePricing extends PricingOptions {
  recetaId: string;
  nombre: string;
  venderPorPiezas: boolean;
  piezas: number;
  completo: boolean; // false si algún ingrediente no tiene precio
  faltantes: string[]; // nombres de ingredientes sin precio
  lineas: PricingLine[];
  costoIngredientes: Money;
  gastosFijos: Money;
  empaqueUnitario: Money; // por pieza (o del entero)
  empaque: Money; // empaqueUnitario × piezas
  costoTotal: Money;
  compraInicial: Money; // lo que se gasta comprando paquetes completos (no es el costo)
  precioUnitario: Money; // por pieza (o del entero)
  precioTotal: Money; // precioUnitario × piezas
  ganancia: Money; // ganancia real tras redondear
  gananciaPctReal: string; // ej. "151.1"
  redondeado: boolean; // el redondeo movió el precio
}
