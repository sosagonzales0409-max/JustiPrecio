// Respaldo: exportar e importar el archivo de la base (ROADMAP §12.2, D11).
// La copia ES una base SQLite con el mismo esquema que calculadora.db.
//
//   exportarCopia()            → genera el .db en caché (luego se guarda o comparte)
//   revisarCopia(archivo)      → valida, migra y resume una copia ANTES de usarla
//   reemplazarConCopia(copia)  → cambia todos los datos por los de la copia
//
// No pasa por ApiClient: es una operación sobre el archivo del teléfono (§11).
import { drizzle } from "drizzle-orm/expo-sqlite";
import { migrate } from "drizzle-orm/expo-sqlite/migrator";
import { Directory, File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";
import { deserializeDatabaseSync, type SQLiteDatabase } from "expo-sqlite";

import { migraciones, sqlite, VERSION_ESQUEMA } from "./client";

const PREFIJO = "Calculadora-respaldo-";
const MIME = "application/x-sqlite3";

// Tablas que viajan, padres antes que hijos (así se insertan; se borran al revés).
const TABLAS = [
  "settings",
  "ingredients",
  "ingredient_price_history",
  "recipes",
  "recipe_items",
  "recipe_price_snapshots",
] as const;

// Datos de antes de la última importación (para "Volver a tus datos"). Van en
// documentos, no en caché: Android puede vaciar la caché si le falta espacio.
// Funciones y no constantes: move() cambia la ruta del objeto File que se mueve.
const antes = () => new File(Paths.document, "antes-de-importar.db");
const antesTemporal = () => new File(Paths.document, "antes-de-importar.tmp.db");

// Error con un mensaje para el usuario (la pantalla lo muestra tal cual).
export class ErrorCopia extends Error {}

const NO_ES_COPIA = "Este archivo no es un respaldo de la app.";

// "file:///data/.../x.db" → "/data/.../x.db" (SQLite trabaja con rutas).
const ruta = (uri: string) => decodeURIComponent(uri.replace(/^file:\/\//, ""));

const borrarSiExiste = (archivo: File) => {
  if (archivo.exists) archivo.delete();
};

const hoyLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// Copia completa de la base en `destino` (que no debe existir). No se copia el
// archivo tal cual: los últimos cambios pueden seguir en calculadora.db-wal.
// VACUUM INTO genera un archivo nuevo que ya los incluye (y compactado).
const volcarBD = (destino: File) => sqlite.runSync("VACUUM INTO ?", [ruta(destino.uri)]);

// ─── Exportar ─────────────────────────────────────────────────────────────────

export interface CopiaExportada {
  archivo: File;
  nombre: string;
}

// Genera la copia en la caché. La pantalla decide si se guarda o se comparte.
export function exportarCopia(): CopiaExportada {
  limpiarTemporales();
  const nombre = `${PREFIJO}${hoyLocal()}.db`;
  const archivo = new File(Paths.cache, nombre);
  volcarBD(archivo);
  return { archivo, nombre };
}

// El usuario elige una carpeta (Descargas, Drive…) y ahí se crea el archivo.
export async function guardarCopia(copia: CopiaExportada) {
  const carpeta = await Directory.pickDirectoryAsync();
  const destino = carpeta.createFile(copia.nombre, MIME);
  destino.write(await copia.archivo.bytes());
}

export const compartirCopia = (copia: CopiaExportada) =>
  shareAsync(copia.archivo.uri, { mimeType: MIME, dialogTitle: "Respaldo" });

// ─── Temporales ───────────────────────────────────────────────────────────────

// Copias exportadas (y restos de versiones anteriores de esta función).
const TEMPORAL = /^(Calculadora-respaldo-.+\.db|importando\.db)(-wal|-shm|-journal)?$/;

// Se llama al abrir la app y antes de exportar (nunca justo después de
// compartir: la app que recibe el archivo puede seguir leyéndolo). Nunca falla.
export function limpiarTemporales() {
  try {
    for (const item of Paths.cache.list()) {
      if (item instanceof File && TEMPORAL.test(item.name)) item.delete();
    }
    // Una importación interrumpida (app cerrada a la mitad) deja este.
    borrarSiExiste(antesTemporal());
  } catch (error) {
    console.warn("limpiarTemporales", error);
  }
}

// ─── Importar, paso 1: revisar ────────────────────────────────────────────────

// La copia se abre EN MEMORIA desde sus bytes: no se escribe ningún archivo
// temporal, así que no hay rutas, conexiones en caché ni -wal viejos de por medio.
export interface CopiaRevisada {
  db: SQLiteDatabase;
  resumen: { negocio: string; recetas: number; ingredientes: number };
}

// Abre el selector del sistema. null si el usuario cancela.
export async function elegirArchivo(): Promise<File | null> {
  const elegido = await File.pickFileAsync();
  return elegido.canceled ? null : elegido.result;
}

/**
 * Valida una copia y, si viene de una versión anterior de la app, la migra.
 * NUNCA toca los datos actuales ni el archivo elegido.
 * Lanza ErrorCopia con un mensaje para el usuario.
 */
export async function revisarCopia(origen: File): Promise<CopiaRevisada> {
  const bytes = await origen.bytes();
  // Todo archivo SQLite empieza con "SQLite format 3".
  if (bytes.length < 100 || String.fromCharCode(...bytes.subarray(0, 15)) !== "SQLite format 3") {
    console.warn("revisarCopia: no es SQLite", { bytes: bytes.length });
    throw new ErrorCopia(NO_ES_COPIA);
  }

  let copia: SQLiteDatabase;
  try {
    copia = deserializeDatabaseSync(bytes);
  } catch (error) {
    console.warn("revisarCopia: no se pudo abrir", error);
    throw new ErrorCopia(NO_ES_COPIA);
  }

  try {
    let version: number;
    try {
      version = copia.getFirstSync<{ user_version: number }>("PRAGMA user_version")?.user_version ?? 0;
    } catch (error) {
      console.warn("revisarCopia: no se pudo leer", error);
      throw new ErrorCopia(NO_ES_COPIA);
    }
    if (version > VERSION_ESQUEMA) {
      throw new ErrorCopia("Este respaldo es de una versión más nueva de la app. Actualízala e inténtalo de nuevo.");
    }

    const tablas = new Set(
      copia.getAllSync<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table'").map((t) => t.name),
    );
    if (version < 1 || !["recipes", "ingredients"].every((t) => tablas.has(t))) {
      console.warn("revisarCopia: no es de la app", { version, tablas: [...tablas], bytes: bytes.length });
      throw new ErrorCopia(NO_ES_COPIA);
    }

    // quick_check detecta un archivo dañado (descarga cortada, etc.).
    if (copia.getFirstSync<{ quick_check: string }>("PRAGMA quick_check")?.quick_check !== "ok") {
      throw new ErrorCopia("El respaldo está dañado. Prueba con otro.");
    }

    // Copia de una versión anterior: se lleva al esquema actual con las MISMAS
    // migraciones que corren al actualizar la app.
    if (version < VERSION_ESQUEMA) {
      await migrate(drizzle(copia), migraciones);
    }

    const contar = (tabla: string) => copia.getFirstSync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${tabla}`)?.n ?? 0;
    const resumen = {
      negocio: copia.getFirstSync<{ nombre_negocio: string }>("SELECT nombre_negocio FROM settings")?.nombre_negocio ?? "",
      recetas: contar("recipes"),
      ingredientes: contar("ingredients"),
    };
    return { db: copia, resumen };
  } catch (error) {
    copia.closeSync();
    throw error;
  }
}

// Si el usuario cancela después de revisar. Puede llamarse más de una vez
// (botón Cancelar y cierre del diálogo): nunca falla.
export function descartarCopia(copia: CopiaRevisada) {
  try {
    copia.db.closeSync();
  } catch {
    // ya estaba cerrada
  }
}

// ─── Importar, paso 2: reemplazar ─────────────────────────────────────────────

// ¿Hay algo que valga la pena guardar? En una app vacía no se guarda nada (y
// así "Volver a tus datos" no ofrece regresar a una app vacía).
export const tieneDatos = () =>
  !!sqlite.getFirstSync("SELECT 1 FROM recipes UNION ALL SELECT 1 FROM ingredients LIMIT 1");

/**
 * Reemplaza TODOS los datos por los de una copia ya revisada.
 * En UNA transacción: borra cada tabla y copia sus filas desde la copia.
 * Es todo o nada: si algo falla a la mitad, los datos actuales quedan intactos.
 */
export function reemplazarConCopia(copia: CopiaRevisada) {
  // 1. Guardar los datos actuales, por si hay que volver. Primero en un
  //    temporal: el "antes" anterior solo se reemplaza si todo sale bien.
  borrarSiExiste(antesTemporal());
  const guardarAntes = tieneDatos();
  if (guardarAntes) volcarBD(antesTemporal());

  try {
    sqlite.withTransactionSync(() => {
      for (const t of [...TABLAS].reverse()) sqlite.execSync(`DELETE FROM ${t}`);
      for (const t of TABLAS) {
        // Columnas según ESTA app (la copia ya tiene el mismo esquema).
        const columnas = sqlite.getAllSync<{ name: string }>(`PRAGMA table_info(${t})`).map((c) => c.name);
        const filas = copia.db.getAllSync<Record<string, unknown>>(`SELECT ${columnas.join(", ")} FROM ${t}`);
        const insertar = sqlite.prepareSync(
          `INSERT INTO ${t} (${columnas.join(", ")}) VALUES (${columnas.map(() => "?").join(", ")})`,
        );
        try {
          for (const fila of filas) insertar.executeSync(columnas.map((c) => fila[c] as string | number | null));
        } finally {
          insertar.finalizeSync();
        }
      }
    });
  } catch (error) {
    borrarSiExiste(antesTemporal());
    throw error;
  } finally {
    descartarCopia(copia);
  }

  if (guardarAntes) {
    borrarSiExiste(antes());
    antesTemporal().moveSync(antes());
  }
}

// ─── Volver a los datos de antes de importar ──────────────────────────────────

// Fecha de los datos guardados antes de la última importación, o null.
export function fechaAntesDeImportar(): Date | null {
  const archivo = antes();
  return archivo.exists && archivo.lastModified ? new Date(archivo.lastModified) : null;
}

// Se revisa como cualquier copia; reemplazar guarda los datos actuales a su vez.
export const revisarAntesDeImportar = () => revisarCopia(antes());

// Al borrar todo (sección Desarrollo) también se va el "antes".
export function borrarAntesDeImportar() {
  borrarSiExiste(antes());
}
