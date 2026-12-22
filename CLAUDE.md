# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Proyecto

**JustiPrecio**: app de Expo (SDK 57), pensada primero para Android, que ayuda a reposteros y cocineros caseros a ponerle precio a sus recetas: costo de ingredientes → costo de la receta → precio de venta sugerido. Todo es local (SQLite, sin cuenta); una suscripción Pro con RevenueCat desbloquea funciones extra. Los usuarios hablan español, no son técnicos y usan pesos (MXN), así que los textos de la UI van en español y son cortos.

Las decisiones de diseño viven en [docs/DECISIONS.md](docs/DECISIONS.md) (reglas R1–R4, las decisiones «D…» que cita el código, modelo de cálculo §6, modelo de datos y respaldo §12, Pro §13). Los comentarios del código citan esos IDs (p. ej. "D29", "R3"); búscalos ahí en vez de adivinar la intención.

Los identificadores mezclan inglés (API y contrato: `listRecipes`, `RecipeDraft`) y español (dominio, core y db: `costearReceta`, `recetasRepo`, `aCentavos`). Los comentarios van en español.

## Comandos

Es un proyecto de npm (`package-lock.json`): usa `npx`, no `bunx`.

```bash
npx expo start                 # servidor de desarrollo (necesita el dev client, no Expo Go: RevenueCat y otros son nativos)
npm run android                # expo run:android (compilación nativa local)
npm test                       # vitest run (todas las pruebas)
npx vitest run tests/core/precio.test.ts   # un solo archivo
npx vitest run -t "redondeo"               # pruebas cuyo nombre coincide
npx expo lint                  # ESLint (config de expo + prettier, printWidth 120)
npx tsc --noEmit               # revisión de tipos
npx drizzle-kit generate       # después de editar src/db/schema.ts → crea una migración nueva en drizzle/
```

`postinstall` corre `patch-package` (parche de react-native-screens en `patches/`). `android/` e `ios/` se generan y están en `.gitignore`.

## Arquitectura

Arquitectura hexagonal ligera ("puertos y adaptadores") para que las mismas pantallas puedan hablar después con un servidor (DECISIONS §7). Capas, de la UI hacia adentro:

- **`src/app/`**: solo pantallas de Expo Router. `_layout.tsx` aplica las migraciones de Drizzle (`useMigrations`) antes de dibujar nada, escribe `PRAGMA user_version`, configura RevenueCat y crea el único `QueryClient` de TanStack.
- **`src/features/`, `src/ui/`**: componentes por función (asistente de receta, plantillas de la ficha para compartir, paywall, foto) y piezas de UI compartidas con el tema (`src/ui/theme.ts`).
- **`src/api/`**: el puerto. `client.ts` define `ApiClient`, la *única* interfaz que usan las pantallas para leer o guardar datos. `index.ts` exporta el `api` (adaptador local sobre SQLite) y `queryKeys`. Las claves están anidadas a propósito (p. ej. `shareCard` y `purchasePlan` cuelgan de `["pricing", …]`) para que invalidar un prefijo refresque las vistas que dependen de él; tenlo en cuenta al agregar claves o invalidaciones.
- **`src/api/local/servicios.ts`**: el adaptador local (`createLocalApi(repos, { isPro })`). Valida la entrada con los esquemas zod del contrato, calcula con `core` y devuelve DTOs con el dinero ya formateado (`Money = { amount, currency, display }`). También aplica el límite de recetas del plan gratis (`FREE_RECIPE_LIMIT`, `RecipeLimitError`).
- **`src/contract/`**: tipos DTO y esquemas zod que comparten los formularios y el adaptador. Los decimales viajan como texto (`"0.5"`, `"65.50"`).
- **`src/core/`**: motor de cálculo puro (sin React ni base de datos): costeo, conversión de unidades, precio y ganancia, redondeo comercial, plan de compras y parecido de nombres. Toda la aritmética decimal usa `Big` importado de `@/core/decimal` (única puerta a big.js).
- **`src/db/`**: Drizzle sobre expo-sqlite. `schema.ts` (dinero en enteros `*_centavos`, cantidades decimales como texto, ids UUID como texto, fechas ISO como texto), `repos/` (un repositorio por entidad, armados con `createRepos(db)`), `dinero.ts` (pesos en texto ↔ centavos; solo lo usan los repos) y `respaldo.ts` (exportar/importar el archivo `.db`; queda fuera de `ApiClient` a propósito).
- **`src/seed/`**: ingredientes sugeridos (sin precio) y datos de ejemplo para desarrollo.
- **`src/features/suscripcion/`**: configuración de RevenueCat y `proStatusStore` (store externo que se lee con `usePro()` / `useSyncExternalStore`). El estado Pro *no* se guarda en SQLite.

### Reglas que no se rompen

- **R3: el dinero se calcula en "BACK", nunca en la UI.** Lo que está en `src/app`, `src/ui` y `src/features` puede dar formato, contar, ordenar y validar campos, pero no calcular costos, precios, conversiones ni redondeos. ESLint (`no-restricted-imports`) prohíbe importar `@/core` desde esas carpetas; en su lugar agrega un método a `ApiClient`.
- **R2: los datos se piden por pantalla** con `api` + TanStack Query; no hay un store global con toda la base.
- Nunca uses `number` de JS para dinero. Se mantiene la precisión interna y se redondea solo el resultado final que se muestra (DECISIONS §6.1).
- Cambios de esquema: edita `src/db/schema.ts` y corre `npx drizzle-kit generate`. Nunca edites `drizzle/` a mano. `schema.ts` debe usar imports relativos (drizzle-kit lo lee fuera de Metro). Las migraciones se empaquetan como texto `.sql` con `babel-plugin-inline-import` y `sql` en los `sourceExts` de Metro.
- Importar un respaldo carga el archivo en memoria (`deserializeDatabaseSync`); no vuelvas al archivo temporal + `ATTACH` (falló en el teléfono; ver DECISIONS §12.2).

## Pruebas

Vitest en Node (`vitest.config.mts` apunta `@` → `src` y simula `expo-crypto`). `expo-sqlite` no corre en Node, así que las pruebas de base de datos y del adaptador usan `tests/db/db-de-prueba.ts`: una base `better-sqlite3` en memoria con las mismas migraciones de `drizzle/`. Una prueba típica del adaptador: `createLocalApi(createRepos(dbDePrueba()))`. `tests/core/` tiene pruebas con respuesta conocida del motor de cálculo (incluye los límites del redondeo).
