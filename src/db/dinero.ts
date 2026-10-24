// Pesos ("65.50") ↔ centavos (6550). Solo los repositorios usan esto (D20).
import { Big } from "@/core/decimal";

// Un campo opcional vacío ("") cuenta como 0.
export const aCentavos = (pesos: string) => (pesos === "" ? 0 : Number(new Big(pesos).times(100).round(0).toFixed(0)));

export const aPesos = (centavos: number) => new Big(centavos).div(100).toFixed(2);
