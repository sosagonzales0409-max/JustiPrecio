// Configuración de drizzle-kit (corre en la PC, no en el teléfono).
// `npx drizzle-kit generate` lee el esquema y escribe las migraciones en drizzle/.
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  driver: "expo",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
});
