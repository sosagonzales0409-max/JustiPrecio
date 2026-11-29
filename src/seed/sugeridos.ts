// Ingredientes sugeridos (DECISIONS §12.3): parte de la app, sin precio. No se
// guardan en la base; aparecen en el selector hasta que el usuario los usa.
import type { SuggestedIngredient } from "@/contract/ingredients";

// Las piezas por kilo son estimaciones de ejemplo; las reales salen de la investigación (§16).
export const SUGERIDOS: SuggestedIngredient[] = [
  { nombre: "Huevo", unidadCompra: "kg", unidadHabitual: "pza", piezasPorKg: 16 },
  { nombre: "Limón", unidadCompra: "kg", unidadHabitual: "pza", piezasPorKg: 12 },
  { nombre: "Avena", unidadCompra: "kg", unidadHabitual: "g", piezasPorKg: null },
  { nombre: "Canela en polvo", unidadCompra: "g", unidadHabitual: "g", piezasPorKg: null },
  { nombre: "Extracto de vainilla", unidadCompra: "ml", unidadHabitual: "cdita", piezasPorKg: null },
  { nombre: "Grenetina", unidadCompra: "g", unidadHabitual: "g", piezasPorKg: null },
  { nombre: "Leche condensada", unidadCompra: "g", unidadHabitual: "g", piezasPorKg: null },
  { nombre: "Aceite vegetal", unidadCompra: "l", unidadHabitual: "taza", piezasPorKg: null },
];
