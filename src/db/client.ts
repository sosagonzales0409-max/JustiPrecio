// Conexión única a la base local. Las migraciones se aplican en src/app/_layout.tsx.
import { drizzle } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync } from "expo-sqlite";

import * as schema from "./schema";

const sqlite = openDatabaseSync("calculadora.db");

// SQLite no revisa las llaves foráneas a menos que se active en cada conexión.
sqlite.execSync("PRAGMA foreign_keys = ON");

export const db = drizzle(sqlite, { schema });
