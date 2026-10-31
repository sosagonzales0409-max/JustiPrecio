// Adaptador local de ApiClient: las reglas de la app sobre los repositorios
// SQLite. Valida, calcula con `core` y entrega todo formateado (R3).
import type { ApiClient } from "@/api/client";
import {
  etiquetaUnidad,
  UNIDADES_COMPRA,
  newIngredientSchema,
  updateIngredientSchema,
  updatePricesSchema,
  type IngredientDetail,
  type IngredientListItem,
  type IngredientMatch,
  type Unidad,
} from "@/contract/ingredients";
import { pricingOptionsSchema, type PricingOptions, type RecipePricing } from "@/contract/pricing";
import { purchasePlanRequestSchema, type PurchaseLine } from "@/contract/purchase";
import {
  FREE_RECIPE_LIMIT,
  RecipeLimitError,
  recipeDraftSchema,
  recipeItemSchema,
  type Money,
  type RecipeDraft,
} from "@/contract/recipes";
import { businessSchema, type Business } from "@/contract/business";
import { settingsSchema, type Settings } from "@/contract/settings";
import { newImageSchema, PLANTILLAS_FICHA, plantillaFichaSchema, type StoredImage } from "@/contract/share";
import { planDeCompras } from "@/core/compras";
import { costearReceta, costoLinea, costoPorUnidadBase, type IngredienteCosteo } from "@/core/costeo";
import { Big } from "@/core/decimal";
import { formatearCantidad, formatearPesos, formatearPesosPrecisos } from "@/core/formato";
import { limpiarNombre, nombreDeCopia, normalizarNombre, similitud, UMBRAL_PARECIDO } from "@/core/nombres";
import { calcularPrecioVenta, gananciaConPrecioPropio } from "@/core/precio";
import { debeRecordar, diasEntre, haceDias, posponerHasta } from "@/core/recordatorio";
import { piezasPorKgAplicable, TIPO_UNIDAD, unidadesPermitidas } from "@/core/unidades";
import type { Repos } from "@/db/repos";
import type { Imagen, Ingrediente, Receta } from "@/db/repos/tipos";
import { SUGERIDOS } from "@/seed/sugeridos";

const UNIDAD_BASE = { masa: "g", volumen: "ml", pieza: "pza" } as const;

// Ajustes mientras el usuario no guarde los suyos.
const AJUSTES_INICIALES: Settings = { gananciaPct: 100, gastosFijos: "", redondear: true };
const NEGOCIO_INICIAL: Business = { nombreNegocio: "", contacto: "", redesSociales: "", zonaEntrega: "", horario: "" };

const aStoredImage = (img: Imagen | null): StoredImage | null =>
  img ? { uri: `data:image/jpeg;base64,${img.base64}`, ancho: img.ancho, alto: img.alto } : null;

const mxn = (monto: Big): Money => ({
  amount: monto.toFixed(2),
  currency: "MXN",
  display: formatearPesos(monto),
});

const cantidadTexto = (cantidad: string, unidad: Unidad) => `${cantidad} ${etiquetaUnidad(cantidad, unidad)}`;

// Los formularios muestran vacío en lugar de "0.00".
const vacioSiCero = (pesos: string) => (new Big(pesos).eq(0) ? "" : pesos);

const costeo = (ing: Ingrediente): IngredienteCosteo => ({
  presentacionCantidad: new Big(ing.presentacionCantidad),
  unidadCompra: ing.unidadCompra,
  precio: ing.precio === null ? null : new Big(ing.precio),
  piezasPorKg: ing.piezasPorKg,
});

// Comprado por peso y usado por pieza (huevo): costo estimado de cada pieza.
const costoPorPieza = (ing: Ingrediente) => {
  const base = costoPorUnidadBase(costeo(ing));
  return ing.piezasPorKg && base ? base.times(1000).div(ing.piezasPorKg) : null;
};

const porId = (ingredientes: Ingrediente[]) => new Map(ingredientes.map((i) => [i.id, i]));

type LocalApiOptions = {
  // ¿Tiene Pro? Sin esta opción no hay límite de recetas (ejemplos, pruebas).
  isPro?: () => boolean;
};

export function createLocalApi(repos: Repos, { isPro = () => true }: LocalApiOptions = {}): ApiClient {
  // Crear o duplicar sin Pro: hasta FREE_RECIPE_LIMIT recetas.
  const checkRecipeLimit = () => {
    if (!isPro() && repos.recetas.listar().length >= FREE_RECIPE_LIMIT) throw new RecipeLimitError();
  };

  // Solo los ingredientes que usan estas líneas (no todo el catálogo).
  const ingredientesDe = (items: { ingredienteId: string }[]) =>
    porId(repos.ingredientes.obtenerVarios([...new Set(items.map((it) => it.ingredienteId))]));

  const ajustes = () => repos.ajustes.obtener() ?? AJUSTES_INICIALES;
  const negocio = () => repos.ajustes.obtenerNegocio() ?? NEGOCIO_INICIAL;

  // `recetas`: en cuántas recetas se usa.
  const aListItem = (ing: Ingrediente, recetas: number): IngredientListItem => {
    const base = costoPorUnidadBase(costeo(ing));
    const porPieza = costoPorPieza(ing);
    return {
      id: ing.id,
      nombre: ing.nombre,
      unidadHabitual: ing.unidadHabitual,
      unidadesPermitidas: unidadesPermitidas(ing.unidadCompra, { piezasPorKg: ing.piezasPorKg }),
      piezasPorKg: ing.piezasPorKg,
      presentacion: cantidadTexto(ing.presentacionCantidad, ing.unidadCompra),
      precioPaquete: ing.precio === null ? null : mxn(new Big(ing.precio)),
      costoUnitario: porPieza
        ? `${formatearPesos(porPieza)}/pza`
        : base
          ? `${formatearPesosPrecisos(base)}/${UNIDAD_BASE[TIPO_UNIDAD[ing.unidadCompra]]}`
          : null,
      recetas,
    };
  };

  const calcular = (
    receta: Receta,
    opciones: PricingOptions,
    ingredientes = ingredientesDe(receta.items),
  ): RecipePricing => {
    const lineas = receta.items.map((it) => {
      const ing = ingredientes.get(it.ingredienteId);
      if (!ing) throw new Error(`No existe el ingrediente ${it.ingredienteId}`);
      return {
        nombre: ing.nombre,
        ingrediente: costeo(ing),
        linea: { cantidad: new Big(it.cantidad), unidad: it.unidad, paqueteCompleto: it.paqueteCompleto },
        cantidad: cantidadTexto(it.cantidad, it.unidad),
      };
    });
    const empaqueUnitario = new Big(receta.empaque);
    const gastosFijos = new Big(receta.gastosFijos);
    const costo = costearReceta({ lineas, gastosFijos, empaqueUnitario, piezas: receta.piezas });
    const sugerido = calcularPrecioVenta({
      costoTotal: costo.costoTotal,
      piezas: receta.piezas,
      gananciaPct: new Big(opciones.gananciaPct),
      redondear: opciones.redondear,
    });
    // Con "tu precio" (D54) la ganancia sale de ese precio; el sugerido queda para comparar.
    const precio =
      opciones.precioPropio === null
        ? sugerido
        : gananciaConPrecioPropio({
            costoTotal: costo.costoTotal,
            piezas: receta.piezas,
            precioUnitario: new Big(opciones.precioPropio),
          });
    return {
      recetaId: receta.id,
      nombre: receta.nombre,
      venderPorPiezas: receta.venderPorPiezas,
      piezas: receta.piezas,
      gananciaPct: opciones.gananciaPct,
      redondear: opciones.redondear,
      precioPropio: opciones.precioPropio === null ? null : new Big(opciones.precioPropio).toFixed(2),
      completo: costo.faltantes.length === 0,
      faltantes: costo.faltantes,
      lineas: lineas.map((l, i) => {
        const c = costo.costosLinea[i];
        return { nombre: l.nombre, cantidad: l.cantidad, costo: c ? mxn(c) : null };
      }),
      costoIngredientes: mxn(costo.costoIngredientes),
      gastosFijos: mxn(gastosFijos),
      empaqueUnitario: mxn(empaqueUnitario),
      empaque: mxn(costo.empaque),
      costoTotal: mxn(costo.costoTotal),
      compraInicial: mxn(costo.compraInicial),
      precioSugerido: mxn(sugerido.precioUnitario),
      precioUnitario: mxn(precio.precioUnitario),
      precioTotal: mxn(precio.precioTotal),
      ganancia: mxn(precio.ganancia),
      gananciaPctReal: precio.gananciaPctReal.toFixed(1),
      perdida: precio.ganancia.lt(0) ? mxn(precio.ganancia.abs()) : null,
      redondeado: sugerido.redondeado,
    };
  };

  // BACK valida siempre, aunque la pantalla ya lo haya hecho.
  const validarReceta = (draft: RecipeDraft) => {
    const valido = recipeDraftSchema.parse(draft);
    const ingredientes = ingredientesDe(valido.items);
    for (const it of valido.items) {
      if (!ingredientes.has(it.ingredienteId)) throw new Error(`No existe el ingrediente ${it.ingredienteId}`);
    }
    return valido;
  };

  const buscarCoincidencia = (nombre: string): IngredientMatch => {
    const norm = normalizarNombre(nombre);
    if (norm.length < 3) return { exacto: null, parecido: null };
    const ingredientes = repos.ingredientes.listar();
    const encontrado = (ing: Ingrediente) => aListItem(ing, repos.recetas.queUsan(ing.id).length);
    const exacto = ingredientes.find((i) => normalizarNombre(i.nombre) === norm);
    if (exacto) return { exacto: encontrado(exacto), parecido: null };
    const parecido = ingredientes.find((i) => similitud(i.nombre, nombre) >= UMBRAL_PARECIDO);
    return { exacto: null, parecido: parecido ? encontrado(parecido) : null };
  };

  return {
    async listRecipes() {
      // Todas las recetas: aquí sí hacen falta todos los ingredientes.
      const ingredientes = porId(repos.ingredientes.listar());
      return repos.recetas.listar().map((r) => {
        const p = calcular(r, r, ingredientes);
        return {
          id: r.id,
          nombre: r.nombre,
          venderPorPiezas: r.venderPorPiezas,
          piezas: r.piezas,
          costo: p.costoTotal,
          precio: p.precioUnitario,
          faltantes: p.faltantes,
          precioCambio: r.precioCambio,
          pierde: p.perdida !== null,
        };
      });
    },

    async saveRecipe(draft) {
      checkRecipeLimit();
      const valido = validarReceta(draft);
      // Una receta nueva toma la ganancia y el redondeo de Ajustes.
      const { gananciaPct, redondear } = ajustes();
      return repos.recetas.crear({ ...valido, gananciaPct, redondear, precioPropio: null });
    },

    async getRecipe(id) {
      const r = repos.recetas.obtener(id);
      if (!r) return null;
      const ingredientes = ingredientesDe(r.items);
      return {
        nombre: r.nombre,
        venderPorPiezas: r.venderPorPiezas,
        piezas: r.piezas,
        empaque: vacioSiCero(r.empaque),
        gastosFijos: vacioSiCero(r.gastosFijos),
        notas: r.notas,
        items: r.items.map((it) => {
          const ing = ingredientes.get(it.ingredienteId);
          if (!ing) throw new Error(`No existe el ingrediente ${it.ingredienteId}`);
          return {
            ...it,
            nombre: ing.nombre,
            unidades: unidadesPermitidas(ing.unidadCompra, { piezasPorKg: ing.piezasPorKg }),
            piezasPorKg: ing.piezasPorKg,
          };
        }),
      };
    },

    async updateRecipe(id, draft) {
      if (!repos.recetas.obtener(id)) throw new Error("La receta ya no existe");
      // Se conservan la ganancia y el redondeo elegidos en Resultado.
      repos.recetas.actualizar(id, validarReceta(draft));
    },

    async deleteRecipe(id) {
      if (!repos.recetas.obtener(id)) throw new Error("La receta ya no existe");
      repos.recetas.borrar(id);
    },

    async duplicateRecipe(id) {
      const original = repos.recetas.obtener(id);
      if (!original) throw new Error("La receta ya no existe");
      checkRecipeLimit();
      const nombres = repos.recetas.listar().map((r) => r.nombre);
      // La foto vive en otra tabla y no se copia; el aviso "precio cambió" tampoco.
      return repos.recetas.crear({ ...original, nombre: nombreDeCopia(original.nombre, nombres) });
    },

    async getPurchasePlan(entrada) {
      const pedidas = purchasePlanRequestSchema.parse(entrada).recetas.map(({ id, veces }) => {
        const receta = repos.recetas.obtener(id);
        if (!receta) throw new Error("La receta ya no existe");
        return { receta, veces };
      });
      const ingredientes = ingredientesDe(pedidas.flatMap((p) => p.receta.items));
      const ingrediente = (id: string) => {
        const ing = ingredientes.get(id);
        if (!ing) throw new Error(`No existe el ingrediente ${id}`);
        return ing;
      };

      const plan = planDeCompras(
        pedidas.map(({ receta, veces }) => ({
          veces,
          lineas: receta.items.map((it) => ({
            ingredienteId: it.ingredienteId,
            ingrediente: costeo(ingrediente(it.ingredienteId)),
            linea: { cantidad: new Big(it.cantidad), unidad: it.unidad, paqueteCompleto: it.paqueteCompleto },
          })),
        })),
      );

      const lineas = plan.renglones
        .map((r): PurchaseLine => {
          const ing = ingrediente(r.ingredienteId);
          const tipo = TIPO_UNIDAD[ing.unidadCompra];
          const necesario = formatearCantidad(r.necesario, tipo);
          return {
            ingredienteId: r.ingredienteId,
            nombre: ing.nombre,
            // Huevo comprado por kilo: se piensa en piezas, se compra por peso.
            necesitas: r.piezas ? `${formatearCantidad(r.piezas, "pieza")} (≈${necesario})` : necesario,
            comprar: `${r.paquetes} ${r.paquetes === 1 ? "paquete" : "paquetes"} de ${cantidadTexto(ing.presentacionCantidad, ing.unidadCompra)}`,
            sobra: r.sobra.gt(0) ? formatearCantidad(r.sobra, tipo) : null,
            costo: r.costo ? mxn(r.costo) : null,
          };
        })
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

      const faltantes = lineas.filter((l) => !l.costo).map((l) => l.nombre);
      return { lineas, total: mxn(plan.total), completo: faltantes.length === 0, faltantes };
    },

    async getBackupStatus() {
      const respaldo = repos.ajustes.obtenerRespaldo();
      const datos = repos.actividad.fechas();
      const fecha = (iso: string | null) => (iso ? new Date(iso) : null);
      const ahora = new Date();
      const ultimo = fecha(respaldo.ultimo);
      return {
        ultimoRespaldo: ultimo ? `Último respaldo: ${haceDias(diasEntre(ultimo, ahora))}` : "Aún no haces un respaldo",
        recordar: debeRecordar({
          ahora,
          ultimoRespaldo: ultimo,
          pospuestoHasta: fecha(respaldo.pospuestoHasta),
          primerDato: fecha(datos.primera),
          ultimoCambio: fecha(datos.ultima),
        }),
      };
    },

    async markBackupDone() {
      repos.ajustes.marcarRespaldo(new Date().toISOString());
    },

    async postponeBackupReminder() {
      repos.ajustes.posponerRecordatorio(posponerHasta(new Date()).toISOString());
    },

    async previewRecipeCost(items) {
      const ingredientes = ingredientesDe(items);
      const faltantes = new Set<string>();
      const costos = items.map((it) => {
        const ing = ingredientes.get(it.ingredienteId);
        if (!ing) return null;
        if (ing.precio === null) {
          faltantes.add(ing.nombre);
          return null;
        }
        // Mientras se escribe, una cantidad vacía o incompleta ("2.") no tiene costo todavía.
        const linea = recipeItemSchema.safeParse(it);
        if (!linea.success) return null;
        return costoLinea(
          {
            cantidad: new Big(linea.data.cantidad),
            unidad: linea.data.unidad,
            paqueteCompleto: linea.data.paqueteCompleto,
          },
          costeo(ing),
        );
      });
      const total = costos.reduce<Big>((suma, c) => (c ? suma.plus(c) : suma), new Big(0));
      return {
        costos: costos.map((c) => (c ? mxn(c) : null)),
        costoIngredientes: mxn(total),
        faltantes: [...faltantes],
      };
    },

    async getPricing(recetaId) {
      const r = repos.recetas.obtener(recetaId);
      if (!r) return null;
      // Ver el Resultado cuenta como "precio revisado": se quita el aviso de Home.
      if (r.precioCambio) repos.recetas.marcarPrecioRevisado(recetaId);
      return calcular(r, r);
    },

    async previewPricing(recetaId, opciones) {
      const r = repos.recetas.obtener(recetaId);
      return r ? calcular(r, pricingOptionsSchema.parse(opciones)) : null;
    },

    async saveSaleOptions(recetaId, opciones) {
      if (!repos.recetas.obtener(recetaId)) throw new Error("La receta ya no existe");
      repos.recetas.guardarOpcionesVenta(recetaId, pricingOptionsSchema.parse(opciones));
    },

    async getRecipeImage(recetaId) {
      return aStoredImage(repos.imagenes.obtener(recetaId));
    },

    async saveRecipeImage(recetaId, imagen) {
      if (!repos.recetas.obtener(recetaId)) throw new Error("La receta ya no existe");
      repos.imagenes.guardar({ recetaId, ...newImageSchema.parse(imagen) });
    },

    async removeRecipeImage(recetaId) {
      repos.imagenes.borrar(recetaId);
    },

    // Usa lo guardado de la receta (ganancia y redondeo), no lo que se esté probando.
    async getShareCard(recetaId) {
      const receta = repos.recetas.obtener(recetaId);
      if (!receta) throw new Error("La receta ya no existe");
      const p = calcular(receta, receta);
      if (!p.completo) throw new Error(`Falta el precio de: ${p.faltantes.join(", ")}`);
      const n = negocio();
      // Una plantilla que ya no existe (respaldo de otra versión) vuelve a la primera.
      const plantilla = plantillaFichaSchema.safeParse(repos.ajustes.obtenerPlantilla());
      return {
        plantilla: plantilla.success ? plantilla.data : PLANTILLAS_FICHA[0],
        nombre: receta.nombre,
        precio: p.precioUnitario.display,
        detalle: receta.venderPorPiezas ? "por pieza" : null,
        negocio: n.nombreNegocio.trim() || null,
        contacto: n.contacto.trim() || null,
        redesSociales: n.redesSociales.trim() || null,
        zonaEntrega: n.zonaEntrega.trim() || null,
        horario: n.horario.trim() || null,
      };
    },

    async saveShareTemplate(plantilla) {
      repos.ajustes.guardarPlantilla(plantillaFichaSchema.parse(plantilla));
    },

    async listIngredients() {
      const usos = repos.ingredientes.contarUsos();
      return repos.ingredientes
        .listar()
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
        .map((i) => aListItem(i, usos.get(i.id) ?? 0));
    },

    async listSuggestedIngredients() {
      const propios = new Set(repos.ingredientes.listar().map((i) => normalizarNombre(i.nombre)));
      return SUGERIDOS.filter((s) => !propios.has(normalizarNombre(s.nombre)));
    },

    async findIngredientMatch(nombre) {
      return buscarCoincidencia(nombre);
    },

    async saveIngredient(data) {
      const valido = newIngredientSchema.parse(data);
      if (buscarCoincidencia(valido.nombre).exacto) {
        throw new Error(`Ya existe un ingrediente llamado «${valido.nombre}»`);
      }
      const ing = repos.ingredientes.crear({
        nombre: limpiarNombre(valido.nombre),
        unidadCompra: valido.presentacionUnidad,
        presentacionCantidad: valido.presentacionCantidad,
        precio: valido.precio,
        piezasPorKg: piezasPorKgAplicable(valido.presentacionUnidad, valido.piezasPorKg),
        unidadHabitual: valido.presentacionUnidad,
      });
      return aListItem(ing, 0);
    },

    async getIngredient(id): Promise<IngredientDetail | null> {
      const ing = repos.ingredientes.obtener(id);
      if (!ing) return null;
      const usadoEn = repos.recetas.queUsan(id);
      const tipo = TIPO_UNIDAD[ing.unidadCompra];
      const porPieza = costoPorPieza(ing);
      return {
        ...aListItem(ing, usadoEn.length),
        presentacionCantidad: ing.presentacionCantidad,
        unidadCompra: ing.unidadCompra,
        unidadesCompraPermitidas: UNIDADES_COMPRA.filter((u) => TIPO_UNIDAD[u] === tipo),
        precio: ing.precio,
        notaPieza: ing.piezasPorKg
          ? `≈${ing.piezasPorKg} piezas por kilo${porPieza ? ` · ${formatearPesos(porPieza)} por pieza` : ""} (estimado)`
          : null,
        usadoEn,
      };
    },

    async updateIngredient(id, data) {
      const ing = repos.ingredientes.obtener(id);
      if (!ing) throw new Error("El ingrediente ya no existe");
      const valido = updateIngredientSchema.parse(data);
      // El tipo nunca cambia: pasar de kg a L rompería las recetas que lo usan en gramos.
      if (TIPO_UNIDAD[valido.presentacionUnidad] !== TIPO_UNIDAD[ing.unidadCompra]) {
        throw new Error("La presentación debe ser del mismo tipo (peso, volumen o pieza)");
      }
      const nombre = limpiarNombre(valido.nombre);
      // Puede cambiar acentos o mayúsculas de su propio nombre, no tomar el de otro.
      const repetido = buscarCoincidencia(nombre).exacto;
      if (repetido && repetido.id !== id) {
        throw new Error(`Ya existe un ingrediente llamado «${repetido.nombre}»`);
      }
      // Cambiar solo el nombre no mueve costos: no hay aviso.
      const cambioPrecio =
        ing.precio === null ||
        !new Big(valido.precio).eq(ing.precio) ||
        !new Big(valido.presentacionCantidad).eq(ing.presentacionCantidad) ||
        valido.presentacionUnidad !== ing.unidadCompra;
      // Los costos no se guardan: se recalculan al leer. Solo se marca el aviso.
      const recetasAfectadas = repos.ingredientes.actualizar(
        id,
        {
          nombre,
          presentacionCantidad: valido.presentacionCantidad,
          unidadCompra: valido.presentacionUnidad,
          precio: valido.precio,
        },
        cambioPrecio,
      );
      return { recetasAfectadas };
    },

    async updateIngredientPrices(data) {
      const { precios } = updatePricesSchema.parse(data);
      const actuales = porId(repos.ingredientes.obtenerVarios(precios.map((p) => p.id)));
      // "45" y "45.00" son el mismo precio: no cuenta como cambio ni marca recetas.
      const cambios = precios.filter(({ id, precio }) => {
        const ing = actuales.get(id);
        if (!ing) throw new Error("Un ingrediente ya no existe");
        return ing.precio === null || !new Big(precio).eq(ing.precio);
      });
      const recetasAfectadas = repos.ingredientes.actualizarPrecios(cambios);
      return { guardados: cambios.length, recetasAfectadas };
    },

    async deleteIngredient(id) {
      const usos = repos.recetas.queUsan(id).length;
      if (usos > 0) {
        throw new Error(`Se usa en ${usos} ${usos === 1 ? "receta" : "recetas"}. Quítalo de ellas primero.`);
      }
      repos.ingredientes.borrar(id);
    },

    async getSettings() {
      const a = ajustes();
      return { ...a, gastosFijos: a.gastosFijos && vacioSiCero(a.gastosFijos) };
    },

    async updateSettings(data) {
      repos.ajustes.guardar(settingsSchema.parse(data));
    },

    async getBusiness() {
      return negocio();
    },

    async updateBusiness(data) {
      repos.ajustes.guardarNegocio(businessSchema.parse(data));
    },

    async getLogo() {
      return aStoredImage(repos.logo.obtener());
    },

    async saveLogo(imagen) {
      repos.logo.guardar(newImageSchema.parse(imagen));
    },

    async removeLogo() {
      repos.logo.borrar();
    },
  };
}
