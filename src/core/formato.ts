// Formato de dinero para mostrar: BACK entrega el texto listo (Money.display).
import type { Big } from "./decimal";

const pesos = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

// Para costos por gramo o mililitro, que suelen ser fracciones de centavo.
const pesosPrecisos = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 3,
});

// formatearPesos(new Big("1250")) → "$1,250.00"
export const formatearPesos = (monto: Big) => pesos.format(Number(monto.toFixed(2)));

// formatearPesosPrecisos(new Big("0.022")) → "$0.022"
export const formatearPesosPrecisos = (monto: Big) => pesosPrecisos.format(Number(monto.toFixed(3)));
