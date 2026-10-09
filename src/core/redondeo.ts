import { Big } from './decimal';

// Un tramo aplica a los precios menores que `hasta` (exclusivo); `hasta: null`
// es el último tramo, sin límite. Los valores son strings decimales para que
// se puedan guardar tal cual en settings.redondeo_tramos_json.
export interface Tramo {
  hasta: string | null;
  multiplo: string;
}

// p < $50 → $1 · $50 ≤ p < $500 → $5 · p ≥ $500 → $10
export const TRAMOS_POR_DEFECTO: readonly Tramo[] = [
  { hasta: '50', multiplo: '1' },
  { hasta: '500', multiplo: '5' },
  { hasta: null, multiplo: '10' },
];

// Sube `precio` al siguiente múltiplo de `multiplo`; si ya es múltiplo, no se mueve.
export function redondearArriba(precio: Big, multiplo: Big): Big {
  if (multiplo.lte(0)) {
    throw new RangeError('El múltiplo de redondeo debe ser mayor que 0');
  }
  return precio.div(multiplo).round(0, Big.roundUp).times(multiplo);
}

// Redondeo automático por tramos: siempre hacia arriba, para no perder ganancia.
export function redondearPorTramos(precio: Big, tramos: readonly Tramo[] = TRAMOS_POR_DEFECTO): Big {
  if (precio.lt(0)) {
    throw new RangeError('El precio no puede ser negativo');
  }
  const tramo = tramos.find((t) => t.hasta === null || precio.lt(t.hasta));
  if (!tramo) {
    throw new RangeError('Los tramos de redondeo deben terminar con un tramo sin límite');
  }
  return redondearArriba(precio, new Big(tramo.multiplo));
}
