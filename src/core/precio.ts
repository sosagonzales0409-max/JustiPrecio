// Precio de venta sugerido (markup sobre el costo, D1) con redondeo opcional (D32).
// Entero = 1 pieza; por piezas se calcula y redondea el precio de cada pieza.
import { Big } from "./decimal";
import { redondearPorTramos } from "./redondeo";

export interface EntradaPrecio {
  costoTotal: Big; // costo del lote completo (ingredientes + gastos fijos + empaques)
  piezas: number; // 1 si se vende entero
  gananciaPct: Big; // ej. 150 = 150 %
  redondear: boolean;
}

export interface ResultadoPrecio {
  precioUnitario: Big; // precio de cada pieza (o del entero)
  precioTotal: Big; // precioUnitario × piezas
  ganancia: Big; // precioTotal − costoTotal: la ganancia REAL tras redondear
  gananciaPctReal: Big; // ganancia / costoTotal × 100
  redondeado: boolean; // el redondeo movió el precio
}

export function calcularPrecioVenta({ costoTotal, piezas, gananciaPct, redondear }: EntradaPrecio): ResultadoPrecio {
  if (!Number.isInteger(piezas) || piezas < 1) {
    throw new RangeError("Las piezas deben ser un entero mayor o igual a 1");
  }
  if (gananciaPct.lt(0) || costoTotal.lt(0)) {
    throw new RangeError("El costo y la ganancia no pueden ser negativos");
  }

  const factor = gananciaPct.div(100).plus(1);
  // Sin redondeo comercial igual se sube al centavo, para no perder ni un centavo de ganancia.
  const exacto = costoTotal.div(piezas).times(factor).round(2, Big.roundUp);
  const precioUnitario = redondear ? redondearPorTramos(exacto) : exacto;

  return { ...gananciaReal(costoTotal, piezas, precioUnitario), redondeado: !precioUnitario.eq(exacto) };
}

// "Tu precio" (D54): la ganancia real con el precio al que ya vende.
// Puede ser negativa si el precio no cubre el costo.
export function gananciaConPrecioPropio({
  costoTotal,
  piezas,
  precioUnitario,
}: {
  costoTotal: Big;
  piezas: number;
  precioUnitario: Big;
}): ResultadoPrecio {
  if (!Number.isInteger(piezas) || piezas < 1) {
    throw new RangeError("Las piezas deben ser un entero mayor o igual a 1");
  }
  if (costoTotal.lt(0) || precioUnitario.lte(0)) {
    throw new RangeError("El costo no puede ser negativo y el precio debe ser mayor que 0");
  }
  return { ...gananciaReal(costoTotal, piezas, precioUnitario), redondeado: false };
}

function gananciaReal(costoTotal: Big, piezas: number, precioUnitario: Big) {
  const precioTotal = precioUnitario.times(piezas);
  const ganancia = precioTotal.minus(costoTotal);
  return {
    precioUnitario,
    precioTotal,
    ganancia,
    gananciaPctReal: costoTotal.gt(0) ? ganancia.div(costoTotal).times(100) : new Big(0),
  };
}
