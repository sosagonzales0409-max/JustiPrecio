// Conexión única a la base local. Las migraciones se aplican en src/app/_layout.tsx.
import { drizzle } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync } from "expo-sqlite";

import migraciones from "../../drizzle/migrations";
import * as schema from "./schema";

export { migraciones };

// Conexión directa de expo-sqlite (la usa el respaldo: VACUUM INTO, ATTACH…).
export const sqlite = openDatabaseSync("calculadora.db");

// SQLite no revisa las llaves foráneas a menos que se active en cada conexión.
sqlite.execSync("PRAGMA foreign_keys = ON");

export const db = drizzle(sqlite, { schema });

// Versión del esquema = cuántas migraciones tiene la app. Viaja dentro de
// cada respaldo (PRAGMA user_version) para saber si hay que migrarlo.
export const VERSION_ESQUEMA = migraciones.journal.entries.length;

// Se llama después de aplicar las migraciones.
export const guardarVersionEsquema = () => sqlite.execSync(`PRAGMA user_version = ${VERSION_ESQUEMA}`);
