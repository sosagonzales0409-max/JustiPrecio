// Formato de dinero y cantidades para mostrar: BACK entrega el texto listo.
import type { Big } from "./decimal";
import type { TipoUnidad } from "./unidades";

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

// Número sin ceros de más: numero(new Big("2.50"), 2) → "2.5" · numero(new Big("1250"), 1) → "1,250"
const numero = (n: Big, decimales: number) =>
  new Intl.NumberFormat("es-MX", { maximumFractionDigits: decimales }).format(Number(n.toFixed(decimales)));

// Cantidad en unidad base (g, ml o pza) lista para leer; desde 1000 pasa a kg o L.
//   formatearCantidad(new Big("700"), "masa") → "700 g" · (new Big("1250"), "masa") → "1.25 kg"
export function formatearCantidad(base: Big, tipo: TipoUnidad): string {
  if (tipo === "pieza") return `${numero(base, 1)} pza`;
  const [chica, grande] = tipo === "masa" ? ["g", "kg"] : ["ml", "L"];
  return base.gte(1000) ? `${numero(base.div(1000), 2)} ${grande}` : `${numero(base, 1)} ${chica}`;
}
