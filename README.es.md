<div align="center">

<img src="assets/images/icon.png" width="96" alt="Ícono de JustiPrecio" style="border-radius: 22%" />

# JustiPrecio

**Costeo y precio de recetas para reposteros y cocineros caseros.**

[English](README.md) · **Español**

[![CI](https://github.com/sosagonzales0409-max/JustiPrecio/actions/workflows/ci.yml/badge.svg)](https://github.com/sosagonzales0409-max/JustiPrecio/actions/workflows/ci.yml)
![Android](https://img.shields.io/badge/Android-3DDC84?logo=android&logoColor=white)
![Expo SDK 57](https://img.shields.io/badge/Expo_SDK-57-000020?logo=expo&logoColor=white)
![React Native 0.86](https://img.shields.io/badge/React_Native-0.86-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![SQLite + Drizzle](https://img.shields.io/badge/SQLite-Drizzle_ORM-003B57?logo=sqlite&logoColor=white)
![Sin internet](https://img.shields.io/badge/sin_internet-✓-2F6FDB)
![Licencia](https://img.shields.io/badge/licencia-propietaria-lightgrey)

Android: **[disponible en Google Play](https://play.google.com/store/apps/details?id=com.justiprecio.app)** · iOS: aún no se publica

</div>

---

## Capturas

<p align="center">
  <img src="docs/screenshots/recetas.png" width="23%" alt="Lista de recetas con costo y precio" />
  <img src="docs/screenshots/pastel.png" width="23%" alt="Resultado: precio sugerido, desglose y ganancia" />
  <img src="docs/screenshots/compartir.png" width="23%" alt="Ficha para compartir con foto y precio" />
  <img src="docs/screenshots/super.png" width="23%" alt="Lista del súper (Pro)" />
</p>

## El problema

Mucha gente vende pasteles, galletas y comida hecha en casa, y la mayoría pone el precio "a ojo": "la señora de enfrente lo da en $300". Casi nunca saben cuánto les cuesta de verdad cada pastel, porque los ingredientes se compran por kilo o por lata y se usan por gramo, por taza o por pieza.

JustiPrecio responde una sola pregunta: **¿cuánto cobro?** El usuario captura la receta una vez, con lo que pagó por cada ingrediente, y la app le da el costo, un precio sugerido y la ganancia real. Todo se queda en el teléfono: sin cuenta y sin internet.

## Funciones

**Gratis**

- **Asistente de receta en 3 pasos**: ingredientes, cantidades y empaque, con el costo en vivo mientras se escribe.
- **Los ingredientes se crean desde la receta** con lo indispensable (nombre, presentación y precio), más una lista de ingredientes sugeridos.
- **Conversión de unidades**: gramos, kilos, mililitros, litros, tazas y cucharadas; el huevo comprado por kilo y usado por pieza se estima.
- **"Cobrar el paquete completo"** por línea, para lo que se abre y se tira (una lata de leche condensada).
- **Precio sugerido** con ganancia sobre el costo, entero o por pieza, con redondeo comercial y la ganancia real después de redondear.
- **"Usar tu propio precio"**: muestra la ganancia real, o cuánto se pierde, con el precio al que ya vende.
- **Ficha para compartir**: imagen con la foto del producto, el precio y los datos del negocio, lista para WhatsApp (plantilla "Fiesta").
- **Duplicar receta**, aviso de cambio de precio y la **compra inicial** estimada.
- **Respaldos**: exportar e importar todos los datos en un archivo, con recordatorio cuando hay cambios sin respaldar.
- Hasta **10 recetas**.

**Pro** (suscripción mensual o anual, 7 días gratis)

- **Recetas ilimitadas**.
- **Lista del súper**: se eligen una o varias recetas y cuántas veces se hará cada una; la app suma cada ingrediente entre recetas antes de redondear a paquetes completos.
- **Actualizar precios rápido**: todos los precios de ingredientes en una pantalla, guardados en una sola transacción.
- Dos plantillas más para la ficha: **Vitrina** y **Etiqueta**.

## Tecnologías

| Área | Tecnología |
|---|---|
| App | Expo SDK 57 (development build), React Native 0.86, React 19, TypeScript |
| Navegación | Expo Router (rutas por archivo) |
| Base de datos | `expo-sqlite` + Drizzle ORM, migraciones versionadas |
| Datos por pantalla | TanStack Query v5 |
| Formularios y validación | React Hook Form + zod (contrato compartido) |
| Dinero | `big.js` (centavos enteros en la base) |
| Suscripciones | RevenueCat (`react-native-purchases` y su paywall) |
| Ficha para compartir | `react-native-view-shot`, `expo-image-picker`, `expo-image-manipulator` |
| Pruebas | Vitest + `better-sqlite3` en memoria |
| Builds | EAS Build |

## Arquitectura

Arquitectura hexagonal ligera (puertos y adaptadores). Las pantallas solo conocen una interfaz, `ApiClient`; detrás, un adaptador local valida, calcula y habla con SQLite. Si algún día la app tiene servidor, un adaptador HTTP puede reemplazarlo sin tocar las pantallas.

```mermaid
flowchart TB
    UI["Pantallas y componentes<br/>(src/app, src/features, src/ui)"] -->|"TanStack Query"| API["ApiClient<br/>(src/api/client.ts)"]
    API --> LOCAL["Adaptador local<br/>(src/api/local/servicios.ts)<br/>valida con zod, aplica reglas"]
    CONTRACT["Contrato: DTOs + esquemas zod<br/>(src/contract)"] -.-> UI
    CONTRACT -.-> LOCAL
    LOCAL --> CORE["Motor de cálculo<br/>(src/core)<br/>TypeScript puro + big.js"]
    LOCAL --> REPOS["Repositorios<br/>(src/db/repos)<br/>Drizzle, centavos ↔ pesos"]
    REPOS --> DB[("SQLite")]
```

Cada capa solo conoce a la de abajo: las pantallas no saben de SQL, los servicios no saben de centavos y los repositorios no saben de reglas.

## Decisiones técnicas

| Decisión | Por qué |
|---|---|
| **Dinero en centavos enteros + `big.js`** | El `number` de JavaScript no sirve para dinero (`0.1 + 0.2 !== 0.3`). Los montos se guardan en centavos enteros, las cantidades decimales como texto, y todo cálculo pasa por `big.js` con precisión completa; solo se redondea el resultado final que se muestra. |
| **La UI nunca calcula dinero, y ESLint lo exige** | Las pantallas pueden dar formato, contar y ordenar, pero todo costo, precio, conversión de unidades y redondeo sale del motor a través de `ApiClient`. Una regla `no-restricted-imports` ([`eslint.config.js`](eslint.config.js)) marca como error importar `@/core` desde `src/app`, `src/ui` o `src/features`, así la fórmula nunca termina en dos lugares. |
| **`ApiClient` como único puerto** | Cada pantalla pide sus propios datos (no hay un store global con toda la base) y nunca sabe si responde SQLite o un servidor. Las claves de consulta están anidadas para que invalidar un prefijo refresque todas las vistas que dependen de él. |
| **Respaldos cargados en memoria** | Importar lee el `.db` como bytes y lo abre con `deserializeDatabaseSync`; lo valida (cabecera, versión del esquema, tablas, `quick_check`), lo migra en memoria si es más viejo y reemplaza los datos en una sola transacción. Una primera versión con archivo temporal + `ATTACH` se abría vacía en el teléfono por la caché de conexiones por ruta de expo-sqlite; en memoria no hay ruta, temporal ni WAL viejo. |
| **Estado Pro fuera de SQLite** | Los respaldos se comparten como archivos completos, así que nunca deben llevar una suscripción. El estado Pro lo da RevenueCat (ligado a la cuenta de Google) y vive en un store externo que se lee con `useSyncExternalStore`. El límite del plan gratis se aplica en el adaptador, no en la UI. |
| **Migraciones empaquetadas como texto SQL** | Drizzle Kit genera las migraciones; Babel incluye los `.sql` como texto y la app las aplica antes de dibujar nada, y luego escribe `PRAGMA user_version`, que los respaldos usan para validarse y migrarse. |

La lista completa de reglas y decisiones que citan los comentarios del código (`R3`, `D29`, `§6.1`…) está en [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Calidad

- **125 pruebas** con Vitest, incluidas pruebas con respuesta conocida del motor: cada tramo de redondeo y sus límites exactos ($49.99, $50.00, $499.99, $500.00), el ejemplo completo del pastel, precios faltantes y líneas de paquete completo.
- **Las pruebas de base de datos y del adaptador corren SQL real**: `expo-sqlite` no corre en Node, así que usan una base `better-sqlite3` en memoria con las mismas migraciones de `drizzle/`.
- TypeScript estricto y ESLint + Prettier.
- Lint, tipos y pruebas corren en cada push con [GitHub Actions](.github/workflows/ci.yml).

## Estructura

```
src/
├── app/          # Solo pantallas de Expo Router
├── features/     # Componentes por función: asistente de receta, plantillas, foto, paywall
├── ui/           # Piezas de UI compartidas y tema
├── api/          # ApiClient (el puerto), claves de consulta y el adaptador local
├── contract/     # Tipos DTO y esquemas zod que comparten formularios y adaptador
├── core/         # Motor de cálculo: costeo, unidades, precio, redondeo, lista del súper
├── db/           # Esquema de Drizzle, repositorios, centavos y respaldos
└── seed/         # Ingredientes sugeridos y datos de ejemplo para desarrollo
drizzle/          # Migraciones SQL generadas (nunca se editan a mano)
tests/            # Vitest: core, db, api
docs/             # Decisiones de diseño
```

Los identificadores mezclan inglés (API y contrato: `listRecipes`, `RecipeDraft`) y español (dominio, motor y base: `costearReceta`, `aCentavos`); los comentarios y los textos de la app están en español, el idioma de los usuarios.

## Cómo correrla

Requisitos: Node 22+, Android Studio con un emulador o un teléfono. La app usa módulos nativos (RevenueCat, SQLite), así que necesita un **development build**, no Expo Go.

```sh
npm ci --ignore-scripts   # evita compilar better-sqlite3 (ya trae sus binarios)
npx patch-package         # aplica patches/
npm run android        # compila e instala el development build
npx expo start         # servidor de desarrollo para las siguientes sesiones
```

### Pruebas

```sh
npm test               # Vitest
npx tsc --noEmit       # revisión de tipos
npx expo lint          # ESLint + Prettier
```

## Licencia

Copyright © 2026 Luis Alberto Sosa González. **Todos los derechos reservados.**
Este repositorio es público solo como muestra de portafolio. Ver [LICENSE](LICENSE).

## Contacto

**Luis Alberto Sosa González**<br/>
Frontend Developer (React Native + React) · Next.js · TypeScript · Apps en Google Play y App Store

[![Portafolio](https://img.shields.io/badge/Portafolio-sosadev.online-2F6FDB)](https://sosadev.online/)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-luis--sosa-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/luis-sosa-reactnative/)
[![GitHub](https://img.shields.io/badge/GitHub-sosagonzales0409--max-181717?logo=github&logoColor=white)](https://github.com/sosagonzales0409-max)
[![Correo](https://img.shields.io/badge/Correo-sosadevmx@gmail.com-EA4335?logo=gmail&logoColor=white)](mailto:sosadevmx@gmail.com)
