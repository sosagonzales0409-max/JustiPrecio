import { describe, expect, test } from "vitest";

import { planDeCompras, type RecetaPlan } from "../../src/core/compras";
import type { IngredienteCosteo } from "../../src/core/costeo";
import { Big } from "../../src/core/decimal";
import type { UnidadCodigo } from "../../src/core/unidades";

const ing = (
  cantidad: string,
  unidadCompra: UnidadCodigo,
  precio: string | null,
  piezasPorKg: number | null = null,
): IngredienteCosteo => ({
  presentacionCantidad: new Big(cantidad),
  unidadCompra,
  precio: precio === null ? null : new Big(precio),
  piezasPorKg,
});

const harina = ing("1", "kg", "22");
const azucar = ing("1", "kg", "30");
const huevoCaja = ing("12", "pza", "40");
const huevoPorKilo = ing("1", "kg", "48", 16);
const mantequilla = ing("225", "g", "45");

const linea = (ingredienteId: string, ingrediente: IngredienteCosteo, cantidad: string, unidad: UnidadCodigo) => ({
  ingredienteId,
  ingrediente,
  linea: { cantidad: new Big(cantidad), unidad, paqueteCompleto: false },
});

const pastel: RecetaPlan["lineas"] = [
  linea("harina", harina, "250", "g"),
  linea("azucar", azucar, "200", "g"),
  linea("huevo", huevoCaja, "4", "pza"),
  linea("mantequilla", mantequilla, "225", "g"),
];

const renglon = (plan: ReturnType<typeof planDeCompras>, id: string) => {
  const r = plan.renglones.find((x) => x.ingredienteId === id);
  if (!r) throw new Error(`Falta ${id}`);
  return {
    necesario: r.necesario.toString(),
    paquetes: r.paquetes,
    sobra: r.sobra.toString(),
    costo: r.costo?.toFixed(2),
  };
};

describe("planDeCompras (golden, DECISIONS §5.1)", () => {
  test("2 pasteles: cantidades × 2 y paquetes completos", () => {
    const plan = planDeCompras([{ veces: 2, lineas: pastel }]);

    expect(renglon(plan, "harina")).toEqual({ necesario: "500", paquetes: 1, sobra: "500", costo: "22.00" });
    expect(renglon(plan, "azucar")).toEqual({ necesario: "400", paquetes: 1, sobra: "600", costo: "30.00" });
    expect(renglon(plan, "huevo")).toEqual({ necesario: "8", paquetes: 1, sobra: "4", costo: "40.00" });
    expect(renglon(plan, "mantequilla")).toEqual({ necesario: "450", paquetes: 2, sobra: "0", costo: "90.00" });
    expect(plan.total.toFixed(2)).toBe("182.00");
  });

  test("dos recetas comparten harina: se suma antes de redondear", () => {
    const galletas = [linea("harina", harina, "300", "g")];
    const pan = [linea("harina", harina, "0.4", "kg")];
    const plan = planDeCompras([
      { veces: 1, lineas: galletas },
      { veces: 1, lineas: pan },
    ]);

    // 300 g + 400 g = 700 g → 1 paquete, no 2.
    expect(plan.renglones).toHaveLength(1);
    expect(renglon(plan, "harina")).toEqual({ necesario: "700", paquetes: 1, sobra: "300", costo: "22.00" });
  });

  test("huevo comprado por kilo y usado por pieza: guarda las piezas", () => {
    const plan = planDeCompras([{ veces: 2, lineas: [linea("huevo", huevoPorKilo, "4", "pza")] }]);
    const r = plan.renglones[0];

    // 8 pza ≈ 500 g → 1 kg; sobran 500 g.
    expect(r.piezas?.toString()).toBe("8");
    expect(r.necesario.toString()).toBe("500");
    expect(r.paquetes).toBe(1);
  });

  test("si una receta lo usa por peso, ya no se cuenta en piezas", () => {
    const plan = planDeCompras([
      { veces: 1, lineas: [linea("huevo", huevoPorKilo, "4", "pza")] },
      { veces: 1, lineas: [linea("huevo", huevoPorKilo, "100", "g")] },
    ]);

    expect(plan.renglones[0].piezas).toBeNull();
    expect(plan.renglones[0].necesario.toString()).toBe("350");
  });

  test("sin precio: dice cuántos paquetes, pero no suma al total", () => {
    const vainilla = ing("120", "ml", null);
    const plan = planDeCompras([
      { veces: 1, lineas: [linea("harina", harina, "250", "g"), linea("vainilla", vainilla, "1", "cda")] },
    ]);

    expect(renglon(plan, "vainilla")).toMatchObject({ paquetes: 1, costo: undefined });
    expect(plan.total.toFixed(2)).toBe("22.00");
  });
});
