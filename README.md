<div align="center">

<img src="assets/images/icon.png" width="96" alt="JustiPrecio icon" style="border-radius: 22%" />

# JustiPrecio

**Recipe costing and pricing app for home bakers and cooks.**

**English** · [Español](README.es.md)

[![CI](https://github.com/sosagonzales0409-max/JustiPrecio/actions/workflows/ci.yml/badge.svg)](https://github.com/sosagonzales0409-max/JustiPrecio/actions/workflows/ci.yml)
![Android](https://img.shields.io/badge/Android-3DDC84?logo=android&logoColor=white)
![Expo SDK 57](https://img.shields.io/badge/Expo_SDK-57-000020?logo=expo&logoColor=white)
![React Native 0.86](https://img.shields.io/badge/React_Native-0.86-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![SQLite + Drizzle](https://img.shields.io/badge/SQLite-Drizzle_ORM-003B57?logo=sqlite&logoColor=white)
![Offline-first](https://img.shields.io/badge/offline--first-✓-2F6FDB)
![License](https://img.shields.io/badge/license-proprietary-lightgrey)

Android: **[available on Google Play](https://play.google.com/store/apps/details?id=com.justiprecio.app)** · iOS: not published yet

</div>

---

## Screenshots

<p align="center">
  <img src="docs/screenshots/recetas.png" width="23%" alt="Recipe list with cost and price" />
  <img src="docs/screenshots/pastel.png" width="23%" alt="Result: suggested price, cost breakdown and profit" />
  <img src="docs/screenshots/compartir.png" width="23%" alt="Share card with product photo and price" />
  <img src="docs/screenshots/super.png" width="23%" alt="Shopping list (Pro)" />
</p>

> The app UI is in Spanish: it was built for home bakers in Mexico, priced in Mexican pesos (MXN).

## The problem

Many people sell cakes, cookies and food made at home, and most of them price by eye: "the other lady sells it for $300". They rarely know what each cake really costs them, because ingredients are bought by the kilo or by the can and used by the gram, the cup or the piece.

JustiPrecio answers one question: **how much should I charge?** The user enters the recipe once, with the price they paid for each ingredient, and the app returns the cost, a suggested price and the real profit. Everything stays on the phone: no account, no internet required.

## Features

**Free**

- **3-step recipe wizard**: ingredients, quantities and packaging, with live cost while typing.
- **Ingredients are created from the recipe** with only what is needed (name, package size and price), plus a list of suggested ingredients.
- **Unit conversion**: grams, kilos, millilitres, litres, cups and spoons; eggs bought by the kilo and used by the piece are estimated.
- **"Charge the whole package"** per line, for things that are opened and thrown away (a can of condensed milk).
- **Suggested price** with markup, by the whole cake or by the piece, with commercial rounding and the real profit after rounding.
- **"Use your own price"**: shows the real profit, or how much money is lost, at the price the user already charges.
- **Share card**: an image with the product photo, price and business details, ready for WhatsApp ("Fiesta" template).
- **Duplicate recipe**, price-change alerts and an **initial purchase** estimate.
- **Backups**: export and import all data as a file, with a reminder when there are unsaved changes.
- Up to **10 recipes**.

**Pro** (monthly or yearly subscription, 7-day free trial)

- **Unlimited recipes**.
- **Shopping list**: pick one or more recipes and how many times to make each; the app adds up every ingredient across recipes before rounding to whole packages.
- **Quick price update**: every ingredient price on one screen, saved in a single transaction.
- Two more share-card templates: **Vitrina** and **Etiqueta**.

## Tech stack

| Area | Technology |
|---|---|
| App | Expo SDK 57 (development build), React Native 0.86, React 19, TypeScript |
| Navigation | Expo Router (file-based) |
| Database | `expo-sqlite` + Drizzle ORM, versioned migrations |
| Data fetching | TanStack Query v5 |
| Forms and validation | React Hook Form + zod (shared contract) |
| Money | `big.js` (integer cents in the database) |
| Subscriptions | RevenueCat (`react-native-purchases` and its paywall UI) |
| Share card | `react-native-view-shot`, `expo-image-picker`, `expo-image-manipulator` |
| Tests | Vitest + `better-sqlite3` in memory |
| Builds | EAS Build |

## Architecture

A lightweight hexagonal architecture (ports and adapters). Screens only know one interface, `ApiClient`; behind it, a local adapter validates, calculates and talks to SQLite. If the app ever gets a server, an HTTP adapter can replace it without touching the screens.

```mermaid
flowchart TB
    UI["Screens and components<br/>(src/app, src/features, src/ui)"] -->|"TanStack Query"| API["ApiClient<br/>(src/api/client.ts)"]
    API --> LOCAL["Local adapter<br/>(src/api/local/servicios.ts)<br/>validates with zod, applies rules"]
    CONTRACT["Contract: DTOs + zod schemas<br/>(src/contract)"] -.-> UI
    CONTRACT -.-> LOCAL
    LOCAL --> CORE["Pricing engine<br/>(src/core)<br/>pure TypeScript + big.js"]
    LOCAL --> REPOS["Repositories<br/>(src/db/repos)<br/>Drizzle, cents ↔ pesos"]
    REPOS --> DB[("SQLite")]
```

Each layer only knows the one below it: screens don't know SQL, services don't know about cents, and repositories don't know business rules.

## Technical decisions

| Decision | Why |
|---|---|
| **Money in integer cents + `big.js`** | JavaScript `number` can't represent money (`0.1 + 0.2 !== 0.3`). Amounts are stored as integer cents, decimal quantities as text, and every calculation goes through `big.js` with full internal precision; only the final displayed result is rounded. |
| **The UI never calculates money, enforced by ESLint** | Screens may format, count and sort, but every cost, price, unit conversion and rounding comes from the engine through `ApiClient`. A `no-restricted-imports` rule ([`eslint.config.js`](eslint.config.js)) makes importing `@/core` from `src/app`, `src/ui` or `src/features` a lint error, so the formula can never end up in two places. |
| **`ApiClient` as the only port** | Screens ask for data per screen (no global store with the whole database) and never know whether SQLite or a server answers. Query keys are nested so invalidating a prefix refreshes every dependent view. |
| **Backups loaded in memory** | Import reads the `.db` file as bytes and opens it with `deserializeDatabaseSync`, validates it (header, schema version, tables, `quick_check`), migrates it in memory if it is older, and replaces the data in one transaction. A first version with a temp file + `ATTACH` opened empty on the device because of expo-sqlite's per-path connection cache; the in-memory approach has no path, no temp file and no stale WAL. |
| **Pro status outside SQLite** | Backups are shared as whole files, so they must never carry a subscription. Pro status comes from RevenueCat (tied to the Google account) and lives in an external store read with `useSyncExternalStore`. The free-plan limit is enforced in the adapter, not in the UI. |
| **Migrations bundled as SQL text** | Drizzle Kit generates the migrations; Babel inlines the `.sql` files and the app applies them before rendering anything, then writes `PRAGMA user_version`, which backups use to validate and migrate. |

The full list of rules and decisions cited in code comments (`R3`, `D29`, `§6.1`…) is in [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Quality

- **125 tests** with Vitest, including known-answer tests for the pricing engine: every rounding tier and its exact boundaries ($49.99, $50.00, $499.99, $500.00), the full cake example, missing prices and whole-package lines.
- **Database and adapter tests run on real SQL**: `expo-sqlite` doesn't run in Node, so tests use an in-memory `better-sqlite3` database with the same migrations from `drizzle/`.
- Strict TypeScript and ESLint + Prettier.
- Lint, type check and tests run on every push with [GitHub Actions](.github/workflows/ci.yml).

## Project structure

```
src/
├── app/          # Expo Router screens only
├── features/     # Feature components: recipe wizard, share templates, photo, paywall
├── ui/           # Shared UI pieces and theme
├── api/          # ApiClient (the port), query keys and the local adapter
├── contract/     # DTO types and zod schemas shared by forms and the adapter
├── core/         # Pricing engine: costing, units, price, rounding, shopping list
├── db/           # Drizzle schema, repositories, cents helpers and backups
└── seed/         # Suggested ingredients and sample data for development
drizzle/          # Generated SQL migrations (never edited by hand)
tests/            # Vitest: core, db, api
docs/             # Design decisions
```

Identifiers mix English (API and contract: `listRecipes`, `RecipeDraft`) and Spanish (domain, engine and database: `costearReceta`, `aCentavos`); comments and UI text are in Spanish, the language of the users.

## Running locally

Requirements: Node 22+, Android Studio with an emulator or a device. The app uses native modules (RevenueCat, SQLite), so it needs a **development build**, not Expo Go.

```sh
npm ci --ignore-scripts   # skips compiling better-sqlite3 (it ships prebuilt binaries)
npx patch-package         # applies patches/
npm run android        # builds and installs the development build
npx expo start         # dev server for later sessions
```

### Tests

```sh
npm test               # Vitest
npx tsc --noEmit       # type check
npx expo lint          # ESLint + Prettier
```

## License

Copyright © 2026 Luis Alberto Sosa González. **All rights reserved.**
This repository is public only as a portfolio sample. See [LICENSE](LICENSE).

## Contact

**Luis Alberto Sosa González**<br/>
Frontend Developer (React Native + React) · Next.js · TypeScript · Apps on Google Play and the App Store

[![Portfolio](https://img.shields.io/badge/Portfolio-sosadev.online-2F6FDB)](https://sosadev.online/)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-luis--sosa-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/luis-sosa-reactnative/)
[![GitHub](https://img.shields.io/badge/GitHub-sosagonzales0409--max-181717?logo=github&logoColor=white)](https://github.com/sosagonzales0409-max)
[![Email](https://img.shields.io/badge/Email-sosadevmx@gmail.com-EA4335?logo=gmail&logoColor=white)](mailto:sosadevmx@gmail.com)
