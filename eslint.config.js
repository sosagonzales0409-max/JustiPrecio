// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const eslintPluginPrettierRecommended = require("eslint-plugin-prettier/recommended");

module.exports = defineConfig([
  expoConfig,
  eslintPluginPrettierRecommended,
  {
    ignores: ["dist/*", "drizzle/*", "expo-env.d.ts"],
  },
  // R3: el dinero lo calcula BACK. Las pantallas piden a `api`, nunca al motor.
  {
    files: ["src/app/**", "src/ui/**", "src/features/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/core", "@/core/*", "**/core/*"],
              message: "La UI no calcula dinero: pídelo a `api` (DECISIONS R3).",
            },
          ],
        },
      ],
    },
  },
]);
