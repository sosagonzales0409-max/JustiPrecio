// Unidades y qué unidades se pueden usar en una receta según cómo se compró
// el ingrediente (D28). `core` no depende del contrato: los códigos se repiten
// aquí y una prueba verifica que coincidan.

export type UnidadCodigo = "g" | "kg" | "ml" | "l" | "taza" | "cda" | "cdita" | "pza";
export type TipoUnidad = "masa" | "volumen" | "pieza";

export const TIPO_UNIDAD: Record<UnidadCodigo, TipoUnidad> = {
  g: "masa",
  kg: "masa",
  ml: "volumen",
  l: "volumen",
  taza: "volumen",
  cda: "volumen",
  cdita: "volumen",
  pza: "pieza",
};

// Medidas de cocina en México. Fijas: solo convierten volumen a volumen.
export const ML_POR_MEDIDA = { taza: 240, cda: 15, cdita: 5 } as const;

const POR_TIPO: Record<TipoUnidad, UnidadCodigo[]> = {
  masa: ["g", "kg"],
  volumen: ["ml", "l", "taza", "cda", "cdita"],
  pieza: ["pza"],
};

// Las piezas por kilo solo tienen sentido si se compró por peso: comprado
// por pieza ("cartera de 30") el costo por pieza es exacto, sin estimar.
export function piezasPorKgAplicable(
  unidadCompra: UnidadCodigo,
  piezasPorKg: number | null | undefined,
): number | null {
  return TIPO_UNIDAD[unidadCompra] === "masa" && piezasPorKg ? piezasPorKg : null;
}

// Lo comprado por peso se usa por peso (sin tazas: requeriría estimar densidad);
// solo admite pieza si se conocen sus piezas por kilo (ej. huevo, D26).
export function unidadesPermitidas(
  unidadCompra: UnidadCodigo,
  opciones: { piezasPorKg?: number | null } = {},
): UnidadCodigo[] {
  const tipo = TIPO_UNIDAD[unidadCompra];
  const unidades = [...POR_TIPO[tipo]];
  if (tipo === "masa" && (opciones.piezasPorKg ?? 0) > 0) {
    unidades.push("pza");
  }
  return unidades;
}
