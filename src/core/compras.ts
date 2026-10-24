// Plan de compras (D52): qué comprar para hacer una o varias recetas.
// Cada ingrediente se suma entre recetas ANTES de redondear a paquetes:
// 300 g + 400 g de harina = 700 g → 1 paquete de 1 kg, no 2.
import { cantidadEnBaseDeCompra, presentacionEnBase, type IngredienteCosteo, type LineaCosteo } from "./costeo";
import { Big } from "./decimal";
import { TIPO_UNIDAD } from "./unidades";

export interface RecetaPlan {
  veces: number; // cuántas veces se hace la receta completa
  lineas: { ingredienteId: string; linea: LineaCosteo; ingrediente: IngredienteCosteo }[];
}

export interface RenglonPlan {
  ingredienteId: string;
  ingrediente: IngredienteCosteo;
  necesario: Big; // en la unidad base del paquete (g, ml o pza)
  // Comprado por peso y usado siempre por pieza (huevo): las piezas que se usan.
  // null si alguna receta lo usa por peso o si se compra por pieza.
  piezas: Big | null;
  paquetes: number;
  sobra: Big; // misma unidad que `necesario`
  costo: Big | null; // paquetes × precio; null = falta precio
}

export interface PlanCompras {
  renglones: RenglonPlan[]; // en el orden en que aparecen en las recetas
  total: Big; // suma de los costos que sí tienen precio
}

export function planDeCompras(recetas: RecetaPlan[]): PlanCompras {
  const suma = new Map<string, { ingrediente: IngredienteCosteo; necesario: Big; piezas: Big | null }>();

  for (const { veces, lineas } of recetas) {
    for (const { ingredienteId, linea, ingrediente } of lineas) {
      const necesario = cantidadEnBaseDeCompra(linea, ingrediente).times(veces);
      const porPieza = linea.unidad === "pza" && TIPO_UNIDAD[ingrediente.unidadCompra] === "masa";
      const piezas = porPieza ? linea.cantidad.times(veces) : null;
      const previo = suma.get(ingredienteId);
      suma.set(
        ingredienteId,
        previo
          ? {
              ingrediente,
              necesario: previo.necesario.plus(necesario),
              piezas: previo.piezas && piezas ? previo.piezas.plus(piezas) : null,
            }
          : { ingrediente, necesario, piezas },
      );
    }
  }

  const renglones = [...suma].map(([ingredienteId, { ingrediente, necesario, piezas }]): RenglonPlan => {
    const presentacion = presentacionEnBase(ingrediente);
    const paquetes = necesario.div(presentacion).round(0, Big.roundUp).toNumber();
    return {
      ingredienteId,
      ingrediente,
      necesario,
      piezas,
      paquetes,
      sobra: presentacion.times(paquetes).minus(necesario),
      costo: ingrediente.precio === null ? null : ingrediente.precio.times(paquetes),
    };
  });

  const total = renglones.reduce<Big>((t, r) => (r.costo ? t.plus(r.costo) : t), new Big(0));
  return { renglones, total };
}
