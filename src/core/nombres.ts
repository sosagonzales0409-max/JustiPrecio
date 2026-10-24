// Comparación de nombres de ingredientes: única definición de "mismo nombre"
// y de "nombre parecido". La usan BACK (para impedir duplicados) y las
// búsquedas de coincidencias. También arma el nombre de una receta duplicada.

// Limpieza para MOSTRAR: sin espacios al inicio/fin y sin espacios repetidos.
// Respeta mayúsculas y acentos tal como se escribieron.
//   limpiarNombre("  Harina   de trigo ") → "Harina de trigo"
export const limpiarNombre = (nombre: string) => nombre.trim().replace(/\s+/g, " ");

// Vocales acentuadas → vocal simple. La ñ NO está: "Peña" y "Pena" son distintos.
// Tabla explícita en vez de normalize("NFD"): la regla queda a la vista.
const SIN_ACENTO: Record<string, string> = {
  á: "a",
  à: "a",
  ä: "a",
  â: "a",
  é: "e",
  è: "e",
  ë: "e",
  ê: "e",
  í: "i",
  ì: "i",
  ï: "i",
  î: "i",
  ó: "o",
  ò: "o",
  ö: "o",
  ô: "o",
  ú: "u",
  ù: "u",
  ü: "u",
  û: "u",
};

// Para COMPARAR (nunca se muestra): limpio, en minúsculas y sin acentos, con ñ.
//   normalizarNombre("  AZÚCAR  Glass ") → "azucar glass"
// Si esta regla cambia después de publicar, hay que recalcular los nombres
// normalizados guardados con una migración de datos.
export const normalizarNombre = (nombre: string) =>
  limpiarNombre(nombre)
    .toLocaleLowerCase("es")
    .replace(/[áàäâéèëêíìïîóòöôúùüû]/g, (letra) => SIN_ACENTO[letra]);

// Distancia de Levenshtein: cuántas letras hay que agregar, quitar o cambiar
// para pasar de `a` a `b`.
function distancia(a: string, b: string): number {
  let anterior = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const actual = [i];
    for (let j = 1; j <= b.length; j++) {
      actual[j] = a[i - 1] === b[j - 1] ? anterior[j - 1] : 1 + Math.min(anterior[j], actual[j - 1], anterior[j - 1]);
    }
    anterior = actual;
  }
  return anterior[b.length];
}

// Similitud de 0 (nada que ver) a 1 (iguales), sobre los nombres normalizados.
export function similitud(a: string, b: string): number {
  const na = normalizarNombre(a);
  const nb = normalizarNombre(b);
  const largo = Math.max(na.length, nb.length);
  return largo === 0 ? 1 : 1 - distancia(na, nb) / largo;
}

// Nombre para la copia de una receta: el primero libre entre "X (copia)",
// "X (copia 2)", "X (copia 3)"… Copiar una copia no apila sufijos.
//   nombreDeCopia("Pastel", ["Pastel", "Pastel (copia)"]) → "Pastel (copia 2)"
export function nombreDeCopia(nombre: string, existentes: string[]): string {
  const base = limpiarNombre(nombre).replace(/ \(copia(?: \d+)?\)$/, "");
  const ocupados = new Set(existentes.map(normalizarNombre));
  for (let n = 1; ; n++) {
    const candidato = n === 1 ? `${base} (copia)` : `${base} (copia ${n})`;
    if (!ocupados.has(normalizarNombre(candidato))) return candidato;
  }
}

// Desde qué similitud se avisa "¿Es el mismo?". Con 0.7, "Harina de arroz" y
// "Harina de trigo" (0.73) se marcaban como el mismo; 0.8 sigue detectando
// errores de dedo ("Huebo" → "Huevo" = 0.8).
export const UMBRAL_PARECIDO = 0.8;
