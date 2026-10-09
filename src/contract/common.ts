import { z } from "zod";

// Decimal positivo escrito como string ("250", "0.5"): así no pierde precisión.
export const positiveDecimal = (requiredMessage: string) =>
  z
    .string()
    .trim()
    .min(1, requiredMessage)
    .regex(/^\d+(\.\d+)?$/, "Número no válido")
    .refine((v) => Number(v) > 0, "Debe ser mayor que 0");

// Monto en pesos obligatorio y mayor que 0, hasta 2 decimales ("65", "65.50").
export const requiredMoney = (requiredMessage: string) =>
  z
    .string()
    .trim()
    .min(1, requiredMessage)
    .regex(/^\d+(\.\d{1,2})?$/, "Precio no válido")
    .refine((v) => Number(v) > 0, "Debe ser mayor que 0");

// Monto en pesos escrito como string, hasta 2 decimales ("65", "65.50"). Vacío = sin precio.
export const optionalMoney = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d+(\.\d{1,2})?$/.test(v), "Precio no válido");
