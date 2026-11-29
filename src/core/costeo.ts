// Costo de las líneas de una receta y de la receta completa (DECISIONS §6.1).
import { Big } from "./decimal";
import { TIPO_UNIDAD, ML_POR_MEDIDA, type UnidadCodigo } from "./unidades";

// Lo que el motor necesita saber de un ingrediente para costearlo.
export interface IngredienteCosteo {
  presentacionCantidad: Big; // ej. 1 (kg), 225 (g), 30 (pza)
  unidadCompra: UnidadCodigo;
  precio: Big | null; // precio del paquete; null = falta precio
  piezasPorKg: number | null; // solo si se compró por peso (D26)
}

export interface LineaCosteo {
  cantidad: Big;
  unidad: UnidadCodigo;
  paqueteCompleto: boolean; // D29
}

// Cuántas unidades base (g, ml o pza) hay en 1 de cada unidad.
const A_BASE: Record<UnidadCodigo, number> = {
  g: 1,
  kg: 1000,
  ml: 1,
  l: 1000,
  taza: ML_POR_MEDIDA.taza,
  cda: ML_POR_MEDIDA.cda,
  cdita: ML_POR_MEDIDA.cdita,
  pza: 1,
};

// Lleva la cantidad de la línea a la unidad base de cómo se compró el ingrediente.
//   250 g de harina (kg) → 250 g · 1 taza de leche (L) → 240 ml · 4 pza de huevo (kg, 16/kg) → 250 g
export function cantidadEnBaseDeCompra(linea: LineaCosteo, ing: IngredienteCosteo): Big {
  const tipoLinea = TIPO_UNIDAD[linea.unidad];
  const tipoCompra = TIPO_UNIDAD[ing.unidadCompra];
  if (tipoLinea === tipoCompra) {
    return linea.cantidad.times(A_BASE[linea.unidad]);
  }
  if (tipoLinea === "pieza" && tipoCompra === "masa" && ing.piezasPorKg) {
    return linea.cantidad.times(1000).div(ing.piezasPorKg); // gramos por pieza
  }
  throw new RangeError(`La unidad «${linea.unidad}» no es compatible con «${ing.unidadCompra}»`);
}

// Tamaño del paquete en la unidad base: 1 kg → 1000 g · 1 L → 1000 ml · 30 pza → 30.
export const presentacionEnBase = (ing: IngredienteCosteo): Big =>
  ing.presentacionCantidad.times(A_BASE[ing.unidadCompra]);

// Costo de una línea, o null si al ingrediente le falta el precio.
// Normal: proporcional a lo usado. Paquete completo: los paquetes que se abren.
export function costoLinea(linea: LineaCosteo, ing: IngredienteCosteo): Big | null {
  if (ing.precio === null) return null;
  const paquetes = cantidadEnBaseDeCompra(linea, ing).div(presentacionEnBase(ing));
  return linea.paqueteCompleto ? paquetes.round(0, Big.roundUp).times(ing.precio) : paquetes.times(ing.precio);
}

// Costo por unidad base (g, ml o pza) de un ingrediente, para mostrar "$0.022/g".
export function costoPorUnidadBase(ing: IngredienteCosteo): Big | null {
  if (ing.precio === null) return null;
  return ing.precio.div(presentacionEnBase(ing));
}

export interface EntradaReceta {
  lineas: { linea: LineaCosteo; ingrediente: IngredienteCosteo; nombre: string }[];
  gastosFijos: Big;
  empaqueUnitario: Big; // por pieza (o del entero)
  piezas: number;
}

export interface CostoReceta {
  costosLinea: (Big | null)[];
  costoIngredientes: Big; // suma de las líneas con precio
  faltantes: string[]; // nombres de las líneas sin precio
  empaque: Big; // empaqueUnitario × piezas (D39)
  costoTotal: Big;
  // Lo que se gasta para hacerla desde cero: cada ingrediente en paquetes completos.
  // (Un ingrediente no se repite en la receta, así que basta con línea por línea.)
  compraInicial: Big;
}

export function costearReceta({ lineas, gastosFijos, empaqueUnitario, piezas }: EntradaReceta): CostoReceta {
  const costosLinea = lineas.map((l) => costoLinea(l.linea, l.ingrediente));
  const costoIngredientes = costosLinea.reduce<Big>((suma, c) => (c ? suma.plus(c) : suma), new Big(0));
  const faltantes = lineas.filter((_, i) => costosLinea[i] === null).map((l) => l.nombre);
  const empaque = empaqueUnitario.times(piezas);
  const compraInicial = lineas.reduce<Big>((suma, l) => {
    const c = costoLinea({ ...l.linea, paqueteCompleto: true }, l.ingrediente);
    return c ? suma.plus(c) : suma;
  }, new Big(0));
  return {
    costosLinea,
    costoIngredientes,
    faltantes,
    empaque,
    costoTotal: costoIngredientes.plus(gastosFijos).plus(empaque),
    compraInicial,
  };
}
