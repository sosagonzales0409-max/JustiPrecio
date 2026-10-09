// Adaptador en memoria de ApiClient: hace el papel de BACK mientras no hay
// SQLite. Guarda filas en memoria (se pierden al recargar la app) y calcula
// todo con `core`, igual que lo hará LocalApiAdapter.
import type { ApiClient } from "@/api/client";
import {
  UNIDAD_LABEL,
  UNIDADES_COMPRA,
  updatePriceSchema,
  type IngredientDetail,
  type IngredientListItem,
  type IngredientMatch,
  type NewIngredient,
  type SuggestedIngredient,
  type Unidad,
  type UpdatePrice,
} from "@/contract/ingredients";
import type { PricingOptions, RecipePricing } from "@/contract/pricing";
import {
  recipeDraftSchema,
  recipeItemSchema,
  type Money,
  type RecipeCostPreview,
  type RecipeDraft,
  type RecipeEditable,
  type RecipeItem,
  type RecipeListItem,
} from "@/contract/recipes";
import { settingsSchema, type Settings } from "@/contract/settings";
import { costearReceta, costoLinea, costoPorUnidadBase, type IngredienteCosteo } from "@/core/costeo";
import { Big } from "@/core/decimal";
import { formatearPesos, formatearPesosPrecisos } from "@/core/formato";
import { limpiarNombre, normalizarNombre, similitud, UMBRAL_PARECIDO } from "@/core/nombres";
import { calcularPrecioVenta } from "@/core/precio";
import { piezasPorKgAplicable, TIPO_UNIDAD, unidadesPermitidas } from "@/core/unidades";

import {
  SEED_INGREDIENTES,
  SEED_RECETAS,
  SEED_SUGERIDOS,
  type IngredienteRow,
  type RecetaRow,
} from "./seed";

const UNIDAD_BASE = { masa: "g", volumen: "ml", pieza: "pza" } as const;

const mxn = (monto: Big): Money => ({
  amount: monto.toFixed(2),
  currency: "MXN",
  display: formatearPesos(monto),
});

const cantidadTexto = (cantidad: string, unidad: Unidad) => `${cantidad} ${UNIDAD_LABEL[unidad]}`;

interface Opciones {
  // true: arranca con recetas e ingredientes de ejemplo · false: app en blanco.
  // Los sugeridos siempre están: son parte de la app, no datos de ejemplo.
  datosDeEjemplo: boolean;
}

export function createMemoryApi({ datosDeEjemplo }: Opciones): ApiClient {
  const ingredientes = new Map<string, IngredienteRow>(
    datosDeEjemplo ? SEED_INGREDIENTES.map((r) => [r.id, { ...r }]) : [],
  );
  const recetas = new Map<string, RecetaRow>(
    datosDeEjemplo
      ? SEED_RECETAS.map((r) => [r.id, { ...r, items: r.items.map((it) => ({ ...it })) }])
      : [],
  );
  // Fila única de ajustes (ROADMAP §12.1).
  let ajustes: Settings = { nombreNegocio: "", contacto: "", gananciaPct: 100, gastosFijos: "", redondear: true };

  const costeo = (row: IngredienteRow): IngredienteCosteo => ({
    presentacionCantidad: new Big(row.presentacionCantidad),
    unidadCompra: row.unidadCompra,
    precio: row.precio === null ? null : new Big(row.precio),
    piezasPorKg: row.piezasPorKg,
  });

  const recetasQueUsan = (ingredienteId: string) =>
    [...recetas.values()].filter((r) => r.items.some((it) => it.ingredienteId === ingredienteId));

  // Comprado por peso y usado por pieza (huevo): costo estimado de cada pieza.
  const costoPorPieza = (row: IngredienteRow) => {
    const base = costoPorUnidadBase(costeo(row));
    return row.piezasPorKg && base ? base.times(1000).div(row.piezasPorKg) : null;
  };

  const aListItem = (row: IngredienteRow): IngredientListItem => {
    const base = costoPorUnidadBase(costeo(row));
    const porPieza = costoPorPieza(row);
    return {
      id: row.id,
      nombre: row.nombre,
      unidadHabitual: row.unidadHabitual,
      unidadesPermitidas: unidadesPermitidas(row.unidadCompra, { piezasPorKg: row.piezasPorKg }),
      piezasPorKg: row.piezasPorKg,
      presentacion: cantidadTexto(row.presentacionCantidad, row.unidadCompra),
      precioPaquete: row.precio === null ? null : mxn(new Big(row.precio)),
      costoUnitario: porPieza
        ? `${formatearPesos(porPieza)}/pza`
        : base
          ? `${formatearPesosPrecisos(base)}/${UNIDAD_BASE[TIPO_UNIDAD[row.unidadCompra]]}`
          : null,
      recetas: recetasQueUsan(row.id).length,
    };
  };

  const aDetalle = (row: IngredienteRow): IngredientDetail => {
    const tipo = TIPO_UNIDAD[row.unidadCompra];
    const porPieza = costoPorPieza(row);
    return {
      ...aListItem(row),
      presentacionCantidad: row.presentacionCantidad,
      unidadCompra: row.unidadCompra,
      unidadesCompraPermitidas: UNIDADES_COMPRA.filter((u) => TIPO_UNIDAD[u] === tipo),
      precio: row.precio,
      notaPieza: row.piezasPorKg
        ? `≈${row.piezasPorKg} piezas por kilo${porPieza ? ` · ${formatearPesos(porPieza)} por pieza` : ""} (estimado)`
        : null,
      usadoEn: recetasQueUsan(row.id).map((r) => ({ id: r.id, nombre: r.nombre })),
    };
  };

  const calcular = (receta: RecetaRow, opciones: PricingOptions): RecipePricing => {
    const lineas = receta.items.map((it) => {
      const row = ingredientes.get(it.ingredienteId);
      if (!row) throw new Error(`No existe el ingrediente ${it.ingredienteId}`);
      return {
        nombre: row.nombre,
        ingrediente: costeo(row),
        linea: { cantidad: new Big(it.cantidad), unidad: it.unidad, paqueteCompleto: it.paqueteCompleto },
        cantidad: cantidadTexto(it.cantidad, it.unidad),
      };
    });
    const empaqueUnitario = new Big(receta.empaque || "0");
    const costo = costearReceta({
      lineas,
      gastosFijos: new Big(receta.gastosFijos || "0"),
      empaqueUnitario,
      piezas: receta.piezas,
    });
    const precio = calcularPrecioVenta({
      costoTotal: costo.costoTotal,
      piezas: receta.piezas,
      gananciaPct: new Big(opciones.gananciaPct),
      redondear: opciones.redondear,
    });
    return {
      recetaId: receta.id,
      nombre: receta.nombre,
      venderPorPiezas: receta.venderPorPiezas,
      piezas: receta.piezas,
      gananciaPct: opciones.gananciaPct,
      redondear: opciones.redondear,
      completo: costo.faltantes.length === 0,
      faltantes: costo.faltantes,
      lineas: lineas.map((l, i) => {
        const c = costo.costosLinea[i];
        return { nombre: l.nombre, cantidad: l.cantidad, costo: c ? mxn(c) : null };
      }),
      costoIngredientes: mxn(costo.costoIngredientes),
      gastosFijos: mxn(new Big(receta.gastosFijos || "0")),
      empaqueUnitario: mxn(empaqueUnitario),
      empaque: mxn(costo.empaque),
      costoTotal: mxn(costo.costoTotal),
      compraInicial: mxn(costo.compraInicial),
      precioUnitario: mxn(precio.precioUnitario),
      precioTotal: mxn(precio.precioTotal),
      ganancia: mxn(precio.ganancia),
      gananciaPctReal: precio.gananciaPctReal.toFixed(1),
      redondeado: precio.redondeado,
    };
  };

  const buscarCoincidencia = (nombre: string): IngredientMatch => {
    const norm = normalizarNombre(nombre);
    if (norm.length < 3) return { exacto: null, parecido: null };
    const filas = [...ingredientes.values()];
    const exacto = filas.find((r) => normalizarNombre(r.nombre) === norm);
    if (exacto) return { exacto: aListItem(exacto), parecido: null };
    const parecido = filas.find((r) => similitud(r.nombre, nombre) >= UMBRAL_PARECIDO);
    return { exacto: null, parecido: parecido ? aListItem(parecido) : null };
  };

  return {
    async listRecipes(): Promise<RecipeListItem[]> {
      return [...recetas.values()].map((r) => {
        const p = calcular(r, r);
        return {
          id: r.id,
          nombre: r.nombre,
          venderPorPiezas: r.venderPorPiezas,
          piezas: r.piezas,
          costo: p.costoTotal,
          precio: p.precioUnitario,
          faltantes: p.faltantes,
          precioCambio: r.precioCambio,
        };
      });
    },

    async saveRecipe(draft: RecipeDraft) {
      // BACK valida siempre, aunque la pantalla ya lo haya hecho.
      const valido = recipeDraftSchema.parse(draft);
      for (const it of valido.items) {
        if (!ingredientes.has(it.ingredienteId)) throw new Error(`No existe el ingrediente ${it.ingredienteId}`);
      }
      const id = `r${Date.now()}`;
      recetas.set(id, {
        ...valido,
        id,
        // Una receta nueva toma la ganancia y el redondeo de Ajustes.
        gananciaPct: ajustes.gananciaPct,
        redondear: ajustes.redondear,
        precioCambio: false,
      });
      return { id };
    },

    async getRecipe(id): Promise<RecipeEditable | null> {
      const r = recetas.get(id);
      if (!r) return null;
      return {
        nombre: r.nombre,
        venderPorPiezas: r.venderPorPiezas,
        piezas: r.piezas,
        empaque: r.empaque === "0" ? "" : r.empaque,
        gastosFijos: r.gastosFijos === "0" ? "" : r.gastosFijos,
        notas: r.notas,
        items: r.items.map((it) => {
          const row = ingredientes.get(it.ingredienteId);
          if (!row) throw new Error(`No existe el ingrediente ${it.ingredienteId}`);
          return {
            ...it,
            nombre: row.nombre,
            unidades: unidadesPermitidas(row.unidadCompra, { piezasPorKg: row.piezasPorKg }),
            piezasPorKg: row.piezasPorKg,
          };
        }),
      };
    },

    async updateRecipe(id, draft: RecipeDraft) {
      const r = recetas.get(id);
      if (!r) throw new Error("La receta ya no existe");
      const valido = recipeDraftSchema.parse(draft);
      for (const it of valido.items) {
        if (!ingredientes.has(it.ingredienteId)) throw new Error(`No existe el ingrediente ${it.ingredienteId}`);
      }
      // Se conservan la ganancia y el redondeo elegidos en Resultado.
      recetas.set(id, { ...r, ...valido });
    },

    async previewRecipeCost(items: RecipeItem[]): Promise<RecipeCostPreview> {
      const faltantes = new Set<string>();
      const costos = items.map((it) => {
        const row = ingredientes.get(it.ingredienteId);
        if (!row) return null;
        if (row.precio === null) {
          faltantes.add(row.nombre);
          return null;
        }
        // Mientras se escribe, una cantidad vacía o incompleta ("2.") no tiene costo todavía.
        const linea = recipeItemSchema.safeParse(it);
        if (!linea.success) return null;
        const c = costoLinea(
          { cantidad: new Big(linea.data.cantidad), unidad: linea.data.unidad, paqueteCompleto: linea.data.paqueteCompleto },
          costeo(row),
        );
        return c;
      });
      const total = costos.reduce<Big>((suma, c) => (c ? suma.plus(c) : suma), new Big(0));
      return {
        costos: costos.map((c) => (c ? mxn(c) : null)),
        costoIngredientes: mxn(total),
        faltantes: [...faltantes],
      };
    },

    async getPricing(recetaId) {
      const r = recetas.get(recetaId);
      if (!r) return null;
      // Ver el Resultado cuenta como "precio revisado": se quita el aviso de Home.
      r.precioCambio = false;
      return calcular(r, r);
    },

    async previewPricing(recetaId, opciones) {
      const r = recetas.get(recetaId);
      return r ? calcular(r, opciones) : null;
    },

    async saveSaleOptions(recetaId, opciones) {
      const r = recetas.get(recetaId);
      if (!r) throw new Error("La receta ya no existe");
      r.gananciaPct = opciones.gananciaPct;
      r.redondear = opciones.redondear;
    },

    async listIngredients() {
      return [...ingredientes.values()]
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
        .map(aListItem);
    },

    async listSuggestedIngredients(): Promise<SuggestedIngredient[]> {
      const propios = new Set([...ingredientes.values()].map((r) => normalizarNombre(r.nombre)));
      return SEED_SUGERIDOS.filter((s) => !propios.has(normalizarNombre(s.nombre)));
    },

    async findIngredientMatch(nombre) {
      return buscarCoincidencia(nombre);
    },

    async saveIngredient(data: NewIngredient) {
      if (buscarCoincidencia(data.nombre).exacto) {
        throw new Error(`Ya existe un ingrediente llamado «${data.nombre}»`);
      }
      const row: IngredienteRow = {
        id: `i${Date.now()}`,
        nombre: limpiarNombre(data.nombre),
        unidadCompra: data.presentacionUnidad,
        presentacionCantidad: data.presentacionCantidad,
        precio: data.precio === "" ? null : data.precio,
        piezasPorKg: piezasPorKgAplicable(data.presentacionUnidad, data.piezasPorKg),
        unidadHabitual: data.presentacionUnidad,
      };
      ingredientes.set(row.id, row);
      return aListItem(row);
    },

    async getIngredient(id) {
      const row = ingredientes.get(id);
      return row ? aDetalle(row) : null;
    },

    async updateIngredientPrice(id, data: UpdatePrice) {
      const row = ingredientes.get(id);
      if (!row) throw new Error("El ingrediente ya no existe");
      const valido = updatePriceSchema.parse(data);
      // Cambiar de tipo (kg → L) rompería las recetas que ya lo usan en gramos.
      if (TIPO_UNIDAD[valido.presentacionUnidad] !== TIPO_UNIDAD[row.unidadCompra]) {
        throw new Error("La presentación debe ser del mismo tipo (peso, volumen o pieza)");
      }
      row.presentacionCantidad = valido.presentacionCantidad;
      row.unidadCompra = valido.presentacionUnidad;
      row.precio = valido.precio;
      // Los costos no se guardan: se recalculan al leer. Solo se marca el aviso.
      const afectadas = recetasQueUsan(id);
      for (const r of afectadas) r.precioCambio = true;
      return { recetasAfectadas: afectadas.length };
    },

    async deleteIngredient(id) {
      const usos = recetasQueUsan(id).length;
      if (usos > 0) {
        throw new Error(`Se usa en ${usos} ${usos === 1 ? "receta" : "recetas"}. Quítalo de ellas primero.`);
      }
      ingredientes.delete(id);
    },

    async getSettings() {
      return { ...ajustes };
    },

    async updateSettings(data: Settings) {
      ajustes = settingsSchema.parse(data);
    },
  };
}
