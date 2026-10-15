import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const ruta = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      // "@/db/x" → src/db/x, igual que en tsconfig.json.
      "@": ruta("./src"),
      // expo-crypto es nativo; en Node se usa el crypto de Node.
      "expo-crypto": ruta("./tests/mocks/expo-crypto.ts"),
    },
  },
});
