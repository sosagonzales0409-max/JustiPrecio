# App Calculadora de Precios (nombre temporal)

**Estado:** En desarrollo (v1). Este archivo es el **plan general**; lo hecho y lo pendiente está en [ESTADO.md](ESTADO.md)

**Nivel de dificultad:** Intermedio-bajo (subió de "Bajo" al incluir gastos fijos, conversiones, unidad de venta, respaldo y arquitectura lista para nube)  
**Duración estimada:** v1 ~96–129 h · v1.x por funciones (ver [Roadmap](#15-roadmap-y-estimación)) · v2 ~76–106 h (mucho después)  
**Desarrollo actual:** ver [ESTADO.md](ESTADO.md)  
**Última actualización del plan:** 2026-10-24

> **Alcance de trabajo actual:** primero se hace **v1** (local, sin login). La v2 (nube/suscripción) se menciona solo para dejar el diseño listo y escalable; pagos, fiscal y publicación en tiendas se verán después de v1.

---

## Índice

1. [Descripción](#1-descripción)
2. [Decisiones tomadas](#2-decisiones-tomadas)
3. [Principios de arquitectura (reglas no negociables)](#3-principios-de-arquitectura-reglas-no-negociables)
4. [Alcance por versión](#4-alcance-por-versión)
5. [Funcionalidades](#5-funcionalidades)
6. [Modelo de cálculo](#6-modelo-de-cálculo)
7. [Arquitectura sugerida y por qué](#7-arquitectura-sugerida-y-por-qué)
8. [Comparación con la app Tienda](#8-comparación-con-la-app-tienda)
9. [Stack tecnológico](#9-stack-tecnológico)
10. [Estructura del repositorio](#10-estructura-del-repositorio)
11. [Contrato por vista](#11-contrato-por-vista)
12. [Modelo de datos y respaldo](#12-modelo-de-datos-y-respaldo)
13. [Suscripción VIP (desde v1) y nube (v2, en duda)](#13-suscripción-vip-desde-v1-y-nube-v2-en-duda)
14. [Vistas y diseño sugerido](#14-vistas-y-diseño-sugerido)
15. [Roadmap y estimación](#15-roadmap-y-estimación)
16. [Investigaciones necesarias](#16-investigaciones-necesarias)
17. [Preguntas abiertas y notas para agentes](#17-preguntas-abiertas-y-notas-para-agentes)
18. [Riesgos](#18-riesgos)
19. [Viabilidad de mercado](#19-viabilidad-de-mercado)
20. [Ideas para evaluar después](#20-ideas-para-evaluar-después)

---

## 0. Estado actual

> **Lo hecho y lo pendiente se lleva en [ESTADO.md](ESTADO.md)**; ahí también están el análisis de P19 y los pendientes de v1.x. El plan de compras (v1.x) está en §5.1 y V12.
>
> Donde un boceto de §14 no coincida con la app, **manda la app** (y las decisiones D27–D50).

**Resumen técnico de lo hecho (2026-10-15)**
- **Base:** Expo SDK 57 + Expo Router, TypeScript, estética de Tienda (`src/ui/theme.ts`, íconos lucide, D27), pestañas sin ripple, barra de estado verde, solo tema claro (D34), Toast.
- **`core`:** redondeo por tramos, precio de venta (markup + redondeo, entero/piezas), costeo de líneas y receta (conversiones, piezas por kilo, paquete completo, compra inicial), unidades permitidas (D28), comparación de nombres/duplicados.
- **Persistencia SQLite (F2, 2026-10-15):** Drizzle + expo-sqlite; esquema en `src/db/schema.ts`, migraciones generadas en `drizzle/` y aplicadas al abrir (`useMigrations` en `src/app/_layout.tsx`, que no dibuja pantallas hasta terminar). Repositorios en `src/db/repos/` (reciben la conexión `db`, D44); reglas en `src/api/local/servicios.ts` (`createLocalApi`), que cumple `ApiClient`. El adaptador en memoria se eliminó.
- **Pruebas Vitest (73):** `core`, repositorios y servicios; los dos últimos sobre SQLite real en memoria (`better-sqlite3`) con las mismas migraciones de la app.
- **Datos de ejemplo:** sección "Desarrollo" en Ajustes (solo `__DEV__`) con "Cargar ejemplos" y "Borrar todo" (D48); datos en `src/seed/ejemplos.ts`. Sugeridos en `src/seed/sugeridos.ts`.
- **Pantallas:** Recetas (V2), Nueva/Editar receta en 3 pasos con costo en vivo (V3), selector y alta de ingredientes con sugeridos, autocompletar y anti-duplicados (V4), Resultado con ganancia, redondeo, desglose y compra inicial (V5), Ingredientes (V6), Detalle de ingrediente con actualizar precio y eliminar (V7), Ajustes (V9). Formularios con `KeyboardAwareScrollView` (D49).
- **Respaldo `.db` (2026-10-15):** exportar (compartir o guardar), importar con revisión y migración en memoria, y "Volver a tus datos" (§12.2). `PRAGMA user_version` se escribe al abrir.
- **Dev build** (`npx expo run:android`) y APK de release probados en teléfono.

**Falta para v1:** ver [ESTADO.md](ESTADO.md).

---

## 1. Descripción

App que ayuda a calcular el precio de venta de productos caseros (pasteles, comida, manualidades, etc.). El usuario ingresa la receta con cantidades y precios de cada ingrediente, y la app sugiere un precio justo de venta, ya sea para vender el producto entero o por piezas.

Diferenciador buscado: no solo costo de ingredientes, sino **gastos fijos + empaque + lo que se desperdicia**, con captura rápida (los ingredientes se crean desde la receta), conversiones automáticas (incluido "huevo por kilo → costo por pieza"), en español de México y con recálculo automático cuando cambia el precio de un insumo.

---

## 2. Decisiones tomadas

| # | Decisión | Detalle |
|---|---|---|
| D1 | **Solo markup** en v1 | "Ganancia sobre el costo": costo $100 y ganancia 20% → precio **$120**. Sin interruptor de "margen sobre precio" |
| D2 | **Cálculos de dinero siempre en BACK** | La UI solo hace cálculos de *presentación* (ver §3) |
| D3 | **Expo + expo-sqlite + Drizzle ORM** | La librería más usada y oficial en Expo para datos locales (ver §9) |
| D4 | **Arquitectura hexagonal ligera** | `ApiClient` (puerto) + adaptadores `Local` (v1) / `Http` (v2) + carpeta `core` + repositorios (ver §7). Los repositorios no tienen interfaz propia (D44) |
| D5 | **Los datos se piden por vista** | Contrato por pantalla, sin cargar todo al iniciar (ver §11). Sin paginación en v1 (D43) |
| D6 | **v1 100% local, sin login** | SQLite, funciona offline, sin cuenta |
| D7 | ~~**La nube (v2) es solo para suscriptores (VIP)**~~ *Reemplazada por D58: VIP desde v1, local* | Cobro con **Google Play**; cuenta de usuario solo al activar la nube (ver §13) |
| D8 | **Offline-first también en v2** | El SQLite local nunca desaparece; la nube se suma encima como respaldo/sync |
| D9 | **El stock de ingredientes no es función central** | Se prefieren *registro de compras* y *plan de compras* (D52) (ver §5 y §13.2) |
| D10 | **La calculadora básica siempre es gratis** | Es el gancho de adquisición; lo VIP son extras |
| D11 | **Respaldo = exportar/importar el archivo `.db` de SQLite directamente** | Mismo sistema que la app Tienda; incluido en v1 (ver §12.2) |
| D12 | **Unidad de venta: entero o por piezas** | El usuario elige; si es por piezas, la app usa las piezas que rinde la receta (D25) y sugiere precio por pieza (ver §6.2) |
| D13 | **Redondeo siempre hacia arriba, por tramos, sobre el precio de lo que se vende** | Tramos fijos; solo se activa o desactiva (D32, ver §6.3). Se costea con el **último precio de compra** del ingrediente |
| D14 | **Ingredientes semilla sin precio** | Solo nombre, unidades (compra y uso) y piezas por kilo; el precio lo captura el usuario al usarlo por primera vez (ver §12.3) |
| D15 | **v1 como un solo proyecto Expo (sin monorepo)** | Carpetas `src/core`, `src/contract`, etc. con regla ESLint; se extraen a paquetes cuando exista el servidor (ver §10) |
| D16 | **Pruebas hechas por el propio desarrollador; sin analítica por ahora** | No hay pruebas con usuarias reales ni analítica en v1. Por eso los tests automáticos del motor son esenciales (ver §6.5) |
| D17 | **Botón Compartir + foto opcional del producto** (v1.x) | La foto se guarda dentro de SQLite (reducida) para viajar en el respaldo `.db` (ver §5 y §12) |
| D18 | **Plan de producción** (v1.x) | "Voy a hacer N: ¿qué ingredientes y cuántos paquetes necesito?". Se fusionó con la lista de compras en el **Plan de compras** (D52) |
| D19 | **Sub-recetas fuera por ahora** | ~12–18 h; migración sencilla (una columna en `recipe_items`). Pasan a §20 (D53). Las **variantes** no se incluyen; hay una nota para agentes (ver §5 y §17) |
| D20 | **Dinero en BD como entero en centavos** | `precio_compra`, montos de gastos, etc. se guardan en centavos (`INTEGER`); la precisión decimal (4–6 decimales) solo existe en memoria dentro de `core` (ver §6.1) |
| D21 | **SDK de Expo fijado + dev build, nunca Expo Go de la tienda** | Evita el error "proyecto incompatible con esta versión de Expo Go". Política completa en §9.1 |
| D22 | **Los ingredientes se crean desde la receta y se guardan en la BD al agregarse** | Solo se pide lo indispensable: **nombre + presentación (cantidad y unidad) + precio**. El precio es **obligatorio** al crear y al editar (P19, 2026-10-21); la BD sigue aceptando ingredientes sin precio para datos viejos (ejemplos, respaldos). Al editar se cambian nombre, paquete y precio; el tipo de unidad y las piezas por kilo **no** se editan (ver §5.1) |
| D23 | **Gastos fijos: un monto en pesos por receta** | Solo **$ por receta** (luz, gas, agua…); se quitó el modo "% del costo" (2026-10-09). Valor por defecto en Ajustes, precargado en el Paso 3 y editable por receta. Sin tabla de gastos mensuales ni horas productivas (ver §6.1) |
| D24 | **Sin mano de obra** | El trabajo se paga con la ganancia (markup). Por eso la ganancia por defecto es más alta: chips 50 / 100 / 150 / 200 %, por defecto **100%** (ver §6.1) |
| D25 | **Un solo concepto de rendimiento: "piezas o porciones"** | La receta guarda cuántas piezas rinde (ej. pastel = 12). Ese número se usa en el modo "Por piezas"; no hay un segundo campo de piezas de venta |
| D26 | **Ingredientes comprados por kilo y usados por pieza: la app estima** | Ej. huevo: el usuario registra "1 kg = $48"; la app estima **≈ 16 piezas por kilo** (dato de la semilla) y calcula **≈ $3.00 por pieza**. El usuario no pesa nada; puede ajustar la estimación si quiere (ver §6.1) |
| D27 | **Misma estética e íconos que la app Tienda** | Tokens de Tienda (primario azul `#0088ff`, fondo `#F5F5F5`, tarjetas blancas, títulos en negrita) en `src/ui/theme.ts`; íconos `lucide-react-native`. Reemplaza la paleta terracota original de §14.1. Las pestañas no usan el efecto *ripple* de Android (2026-10-08) |
| D28 | **Tazas y cucharadas solo para lo que se compra por volumen; sin densidad en v1** | Medidas fijas: **1 taza = 240 ml, 1 cda = 15 ml, 1 cdita = 5 ml** (México), y la línea muestra "Se considera 1 taza = 240 ml". Unidades permitidas según cómo se compró: **g/kg → g, kg** (+ pza si tiene piezas por kilo, D26) · **ml/L → ml, L, taza, cda, cdita** · **pza → pza**. Motivo: una taza pesa distinto según el ingrediente (harina ≈120 g, azúcar ≈200 g); un valor único daría hasta 40% de error en el costo. La conversión taza→g con densidad por ingrediente queda como posible mejora (§20). Regla en `src/core/unidades.ts` (2026-10-09) |
| D29 | **Switch "Cobrar el paquete completo" por línea de receta** | El costeo normal es proporcional (250 g de un kilo de $22 = $5.50; el resto del paquete se paga en otras recetas). Para lo que sobra y se tira (lata de leche condensada abierta, crema), la línea cuesta los **paquetes que se abren**: ⌈cantidad / presentación⌉ × precio. Va por línea, no por ingrediente, porque depende de la receta (2026-10-09) |
| D30 | **Sin merma en v1** | La app es para personas con conocimientos básicos que quieren vender, no para profesionales; "merma" confunde. Impacto bajo: en repostería casi todo tiene 0% de merma, las recetas caseras se escriben como se compra ("2 plátanos", con cáscara), el desperdicio de sobrantes lo cubre D29 y hay colchón con gastos fijos y ganancia. Agregarla después es fácil (columna con 0 por defecto) (2026-10-09) |
| D31 | **Sin IVA ni comisión de plataformas en v1** | Son conceptos fiscales y requerían validar con un contador; para quien vende en casa basta con costo + ganancia. Pasan a §20 (2026-10-09) |
| D32 | **Redondeo: siempre por tramos fijos, solo se activa o desactiva** | Switch "Redondear precio" (activado por defecto) en Ajustes y por receta; tramos fijos $1 / $5 / $10 (§6.3), sin editor ni otros modos (fijo a $5, $0.50, "al más cercano") (2026-10-09) |
| D33 | **Sin "piezas por defecto" en Ajustes** | Una receta nueva empieza en 1 pieza y se ajusta con el contador (2026-10-09) |
| D35 | **Una sola ganancia por receta** | `recipes.ganancia_pct` (2026-10-09) |
| D38 | **Entero o por piezas se elige al crear la receta** | Switch "Vender por piezas" en el Paso 1 (apagado = entero, 1 pieza; encendido = contador desde 2). Resultado ya no tiene selector Entero/Piezas (2026-10-09) |
| D39 | **Empaque: un solo monto, × piezas** | Campo $ en el Paso 3 ("Empaque" o "Empaque de cada pieza"); costo de empaque = empaque × piezas. El empaque deja de ser un ingrediente (sin `es_empaque` ni "Agregar empaque") (2026-10-09) |
| D40 | **Sin borradores** | Toda receta guardada aparece en Home; si está incompleta, Home lo avisa ("Falta precio"). El Paso 3 termina con "Guardar y ver precio" (2026-10-09) |
| D41 | **"Compra inicial" en Resultado** | Fuera del desglose: lo que se gasta comprando cada ingrediente en paquetes completos ("Alcanza para varias recetas"). Es la versión gratis del Plan de compras (V12, D52) (2026-10-09) |
| D42 | **Un ingrediente no se repite en una receta** | El selector marca "Ya agregado"; BACK lo rechaza (`validarSinRepetidos`) (2026-10-09) |
| D36 | **Ganancia con chips + "Otro", sin slider** | 50 / 100 / 150 / 200 % y "Otro" para escribir; el slider era un tercer control para el mismo dato y difícil de atinar con el dedo (2026-10-09) |
| D37 | **Sin categorías en v1** | En v1 se capturaban sin usarse (Home no filtra por categoría) y no había dónde crearlas o editarlas. Con pocas recetas, el buscador basta. Tampoco van en v1.x por ahora (D53) (2026-10-09) |
| D34 | **Solo tema claro en v1** | La estética (D27) no tiene modo oscuro y diseñarlo es trabajo doble; `app.json` fija `userInterfaceStyle: "light"`. Modo oscuro pasa a §20 (2026-10-09) |
| D43 | **Sin paginación ni búsqueda en BACK en v1** | Lo normal son 5–10 recetas y como máximo ~50. Cada vista carga su lista completa y el buscador filtra en el teléfono (`filterBySearch`). R2 se sigue cumpliendo: nada se carga al iniciar. Cada consulta pide solo lo que usa (`WHERE`, `COUNT … GROUP BY`) (2026-10-14) |
| D44 | **Repositorios sin interfaces (sin "puertos" de repositorio)** | Los repos (`src/db/repos/`) son funciones que reciben la conexión: `createRepos(db)`. En la app, expo-sqlite; en las pruebas, `better-sqlite3` en memoria con las mismas migraciones. No hay repos falsos: las pruebas cubren reglas y SQL juntos. Si en v2 hace falta Postgres, se agrega lo necesario entonces (2026-10-11) |
| D45 | **Sin columnas de sync en v1** (`version`, `deleted_at`) | Borrado real con `ON DELETE CASCADE` (líneas y fotos se van con su dueño); las líneas de una receta se reemplazan completas al editar. Se agregan con una migración cuando llegue la nube; los datos previos se suben completos. Se conservan `created_at` y `updated_at` (2026-10-11) |
| D46 | **Aviso "precio cambió" = columna `recipes.precio_cambio`** | Al actualizar el precio de un ingrediente, las recetas que lo usan quedan en `true` (misma transacción); abrir el Resultado lo regresa a `false`. Sustituye a `precio_revisado_en` + comparar fechas con el historial (2026-10-11) |
| D47 | **IDs: UUID v4 con `randomUUID()` de `expo-crypto`** | Sin paquete `uuid` ni polyfill. El orden por fecha lo da `created_at`; la ventaja de v7 no se nota con ~50 recetas (2026-10-11) |
| D48 | **Datos de ejemplo solo con dos botones** | Sección "Desarrollo" en Ajustes, visible solo con `__DEV__`: "Cargar ejemplos" (reemplaza recetas e ingredientes; `RECETAS_DE_EJEMPLO = 50`) y "Borrar todo". Sin carga automática ni tabla `meta` (2026-10-14) |
| D49 | **Teclado: `react-native-keyboard-controller`** | Con edge-to-edge, Android ya no encoge la pantalla al abrir el teclado. `KeyboardProvider` en el layout raíz y `KeyboardAwareScrollView` en los formularios (wizard, modal de ingrediente, actualizar precio, Ajustes) (2026-10-14) |
| D50 | **Parche temporal de `react-native-screens` con `patch-package`** | Corrige un cierre de la app al guardar una receta (bug #4429: actualizar el encabezado de una pantalla que ya salió de la pila). El arreglo oficial está en 4.29.0; SDK 57 fija 4.26. Se aplica solo en `postinstall`; se borra al subir de versión (2026-10-14) |
| D51 | **Sin historial de precios** | Se quitaron `ingredient_price_history` y `recipe_price_snapshots` (migración `0005_sin_historial`) y `ENGINE_VERSION`. No cambiaban ningún cálculo (se costea con el último precio, D13) y nadie los leía; lo útil al cambiar un precio ya lo dan el aviso de recetas afectadas y "precio cambió" (D46). Para el público de la app, una tendencia de precios no dice qué hacer (2026-10-24) |
| D52 | **Plan de compras = plan de producción + lista de compras** | Una sola pantalla (V12): se eligen **una o varias recetas** y cuántas veces se hace cada una; BACK suma cada ingrediente entre recetas **antes** de redondear a paquetes y devuelve qué comprar, cuánto sobra y el total. No se guarda: se arma cada vez. Se abre desde el **encabezado de Recetas**. Es **VIP**; la "Compra inicial" de Resultado (una receta, una vez, D41) es la versión gratis. Mientras no se decida cómo cobrar, se programa sin candado (ver §5.1) (2026-10-24) |
| D53 | **Alcance de v1.x reducido** | Quedan **Duplicar receta** y el **Plan de compras** (D52), además de Foto + Compartir (hecho). Fuera por ahora: categorías y favoritos (con 5–10 recetas basta el buscador, D43). Sub-recetas pasan a §20 (2026-10-24) |
| D54 | **"Usar tu propio precio" en Resultado** (v1.x) | Switch + campo con el precio al que ya vende (por pieza si es por piezas). Se guarda en `recipes.precio_propio_centavos` (NULL = usa el sugerido) con "Guardar cambios". Encendido: el precio grande es el suyo y abajo "Sugerido: $X"; se ocultan ganancia y redondeo; el desglose muestra su ganancia real o "⚠ Pierdes $X". Ese precio se usa también en Recetas (con "⚠ Pierdes dinero") y en Compartir. Reemplaza la idea de "aviso de precio mínimo" (2026-10-24) |
| D55 | **Actualizar precios rápido** (v1.x, VIP) | Pantalla con todos los ingredientes y su precio editable; se abre con un ícono en el encabezado de Ingredientes. Solo el precio (el paquete se cambia en el detalle). BACK guarda todo en una transacción y marca "precio cambió" en las recetas afectadas. Sin candado hasta decidir el cobro (2026-10-24) |
| D57 | **Sin onboarding** | La app ya guía en cada paso (pantalla vacía con un solo botón, asistente de 3 pasos con ayudas, avisos en contexto). Se descarta V1 y no se agregan ayudas extra por ahora (2026-10-24) |
| D58 | **Suscripción VIP desde v1, local, con RevenueCat** (reemplaza a D7) | Sin servidor ni cuenta. El estado VIP no va en SQLite (viaja en el respaldo); lo da RevenueCat. Se hace antes del cierre de v1. Ver §13.0 (2026-10-24) |
| D59 | **Gratis hasta 10 recetas, con candado suave** | Al llegar a 10 no se puede crear ni duplicar; todas las recetas existentes siguen funcionando, también si vence la suscripción. Importar un respaldo con más sí se permite. La regla va en BACK (2026-10-24) |
| D60 | **Precio VIP: $40 MXN al mes o $300 al año, 7 días gratis en ambos** | Apps parecidas: calculadora gratis y extras de pago; en México $39–$139/mes, fuera ~$4–10 USD/mes o ~$40 USD/año. Google retiene ~15% en suscripciones (2026-10-24) |
| D61 | **Qué es VIP** | Recetas ilimitadas, Lista del súper (D52), Actualizar precios rápido (D55) y plantillas Vitrina y Etiqueta. Fiesta es gratis. La calculadora y lo demás siguen gratis (D10) (2026-10-24) |
| D56 | **Recordatorio de respaldo** (v1.x) | Ajustes muestra "Último respaldo: hace N días". En Recetas, aviso "Respalda tus recetas" solo si **hubo cambios después del último respaldo** y pasaron más de 30 días (desde el respaldo, o desde el primer dato si nunca hubo). "Ahora no" lo esconde 7 días. Fechas en `settings` (2026-10-24) |

---

## 3. Principios de arquitectura (reglas no negociables)

| # | Regla | Implicación práctica |
|---|---|---|
| R1 | **v1 persiste en SQLite**; **v2 persiste en la nube** (backend propio, solo suscriptores) | El diseño de datos y el contrato son idénticos en ambas versiones. Migrar a nube = cambiar/añadir un adaptador, no reescribir pantallas |
| R2 | **Los datos se piden por vista**, nunca todo al iniciar | Cada pantalla tiene su función/endpoint; sin "store global" con toda la base. Sin paginación en v1 (D43) |
| R3 | **El dinero se calcula siempre en BACK**; la UI solo recibe datos y pinta | Ver tabla de abajo |
| R4 | **Escalabilidad desde el día 1** | IDs generados en cliente (UUID, D47), migraciones versionadas, contrato validado con esquemas. Las columnas de sync se agregan con la nube (D45) |

### R3 en detalle: qué puede y qué no puede hacer la UI

La línea se traza por **qué tipo de número es**, no por qué tan simple es la operación.

| ✅ La UI SÍ puede (presentación) | ❌ La UI NO puede (todo dinero que se muestra o se guarda) |
|---|---|
| Dar formato (`$1,250.00`, `250 g`) con `Intl.NumberFormat('es-MX')` | Costo de una línea, subtotales y totales |
| Contar ("5 ingredientes") | Precio sugerido, precio por pieza, ganancia, porcentajes de ganancia |
| Botones +/− (cambiar el número de porciones o de piezas) | Conversión de unidades (taza→g, kg→g) |
| Ordenar, filtrar, mostrar/ocultar | Redondeo comercial |
| Convertir el texto del teclado a número y validar campos vacíos | Recálculo al cambiar un precio de ingrediente; cantidades y paquetes del plan de compras |

**Regla práctica:** *si es dinero que se muestra o se guarda, lo calcula BACK; si es solo presentación, puede hacerlo la UI.*

**Por qué esta regla:**
1. Lo "sencillo" no se queda sencillo: `cantidad × precio` pronto incluye paquetes completos, conversión y redondeo, y la fórmula acaba en dos sitios.
2. Si la UI y el cálculo guardado difieren por un centavo, el usuario pierde confianza en una app de dinero.
3. Los decimales flotantes fallan (`0.1 + 0.2 = 0.30000000000000004`).
4. En v1 cumplirla no cuesta nada: el "BACK" local responde en milisegundos y no hay red.

Se refuerza con una regla de ESLint (`no-restricted-imports`) para que la UI no importe el motor de cálculo.

### El punto delicado: R3 en la v1 (sin servidor todavía)

En v1 no hay servidor, pero R3 se cumple igual con un **"backend embebido"**:

- Toda la lógica (cálculo, validación, reglas) vive en la carpeta `core`, que **no depende de React ni de la UI**.
- En v1, la app la ejecuta en proceso detrás de la interfaz `ApiClient` (adaptador **Local** → SQLite).
- En v2, el **mismo `core`** corre en el servidor y la app usa el adaptador **HTTP**.
- La UI solo conoce `ApiClient` y los DTOs. No sabe (ni le importa) si responde SQLite local o un servidor.

---

## 4. Alcance por versión

### v1 — MVP local (SQLite, sin login, gratis)
- Recetas, ingredientes (catálogo propio, **creados desde la receta**), costo por ingrediente, costo total, piezas o porciones que rinde.
- **Unidad de venta:** vender entero o por piezas (usa las piezas de la receta y sugiere precio por pieza).
- Gastos fijos (% del costo o monto fijo), empaque, "cobrar el paquete completo" por línea (D29). **Sin mano de obra** (D24) ni merma (D30).
- Precio sugerido con **markup**, **redondeo hacia arriba por tramos**.
- **Recálculo automático** de recetas afectadas al cambiar un precio, con aviso "precio cambió" (sin historial de precios, D51).
- Conversiones de unidades (kg↔g, L↔ml, taza/cda/cdita↔ml con medidas fijas, **kg↔pieza con piezas por kilo estimadas**, ej. huevo). Sin taza↔g (D28).
- **Ingredientes sugeridos (semilla) sin precio**; aviso de "falta precio" mientras un ingrediente no tenga precio.
- **Exportar / importar respaldo** (archivo `.db`).
- Ajustes: nombre del negocio, contacto, ganancia (markup) por defecto, redondear precio (sí/no), gastos fijos por defecto (% o monto). Moneda siempre MXN; solo tema claro (D34).
- Funciona 100% offline.

### v1.x — Mejoras sin servidor (por funciones, sin orden fijo)
- **Compartir** (imagen con precio) + **foto opcional del producto** (hecho).
- **Duplicar receta**.
- **Plan de compras** con una o varias recetas (D52, VIP).
- **Usar tu propio precio** (D54), **actualizar precios rápido** (D55, VIP) y **recordatorio de respaldo** (D56).
- Fuera por ahora (D53): categorías, favoritos y sub-recetas (§20).

### v2 — Nube y suscripción VIP (mucho después)
- **Gratis:** todo lo de v1.
- **VIP (suscripción por Google Play):** respaldo y sincronización en la nube, multidispositivo, y extras (ver §13.2).
- Cuenta de usuario **solo al activar la nube**; backend propio.
- Posible versión web ligera e iOS más adelante.

---

## 5. Funcionalidades

**Base (del plan original):**
- **Crear receta:** nombre del producto, lista de ingredientes (nombre, cantidad, precio unitario)
- **Costo por ingrediente:** cálculo automático (cantidad × precio unitario)
- **Costo total:** suma de todos los ingredientes
- **Sugerencia de precio:** ganancia sobre el costo configurable (ej. 50%, 100%, 150%, 200%)
- **Precio por pieza:** dividir el costo total entre las N piezas o porciones que rinde (ej. 12 rebanadas)
- **Historial de recetas:** guardar recetas creadas para reutilizarlas
- **Múltiples productos:** pasteles, galletas, bebidas, comida, etc.

**Ampliadas (diferenciadores):**
- **Catálogo de ingredientes reutilizable:** se captura "Harina, 1 kg, $22" una vez (desde la propia receta) y se usa en N recetas.
- **Cobrar el paquete completo** (switch por línea): para lo que sobra y se tira (lata de leche condensada abierta, crema), la línea cuesta los paquetes que se abren (D29).
- **Gastos fijos sencillos** (luz, gas, etc.): el usuario elige **% sobre el costo de ingredientes** o **monto fijo por lote**; sin cálculos mensuales.
- **Empaque** como línea de costo.
- **Unidad de venta (entero o por piezas):** si se vende entero, la app calcula el precio sugerido del lote; si se vende por piezas, usa las piezas que rinde la receta y sugiere el precio por pieza.
- **Escenarios de precio:** mover la ganancia y ver al instante precio, ganancia por pieza y por lote.
- **Recálculo automático** al cambiar un precio de ingrediente + aviso de impacto ("esto afecta 7 recetas").
- **Redondeo comercial** hacia arriba por tramos.
- **Ingredientes sugeridos** sin precio y aviso de precio pendiente.
- **Respaldo:** exportar e importar el archivo de datos.

### 5.1 Crear ingredientes desde la receta (D22)

Al agregar un ingrediente que no existe, se crea **ahí mismo** y se **guarda en la base de datos en ese momento** (`api.saveIngredient`), aunque luego la receta se descarte; así queda disponible para otras recetas.

**Qué datos son realmente necesarios:**

| Dato | ¿Se pide? | Por qué |
|---|---|---|
| **Nombre** | ✅ Obligatorio | Identificarlo. Si coincide con un sugerido (semilla), se toman sus datos (unidad de compra y de uso, piezas por kilo) |
| **Presentación** (cantidad + unidad, ej. 1 kg, 225 g, 12 pza) | ✅ Obligatorio | Sin esto no se puede calcular el costo por gramo/ml/pieza |
| **Precio** | ✅ Se pide, pero **puede quedar pendiente** ("Ahora no") | Si falta, la receta muestra "falta precio" y costo incompleto |
| ¿Es empaque? | ❌ Se infiere | Es empaque si se agregó desde la sección "Empaque" de la receta |
| Densidad (g/ml) | ❌ No en v1 (D28) | Lo comprado por peso se usa por peso; tazas y cucharadas solo para lo comprado por volumen |
| Piezas por kilo | ❌ Solo si hace falta | Se toma de la semilla (huevo ≈ 16). Si no hay dato y la receta lo usa por pieza, se pregunta una vez: "¿Cuántas piezas trae aprox. un kilo?" |

- Si el nombre se parece a uno que ya existe, se avisa: "Ya tienes «Harina de trigo». ¿Usar ese?".

**Plan de compras (v1.x, VIP, D52):** el usuario elige una o varias recetas y cuántas veces hará cada una (ej. 2 pasteles y 1 tanda de galletas), y la app calcula, por ingrediente, cuánto necesita, cuántos paquetes comprar y cuánto sobra. Las cantidades se **suman antes de redondear** (también entre recetas) y se redondean hacia arriba a la presentación comercial. Ejemplo con 2 pasteles:

| Ingrediente | Necesitas | Presentación | Compras | Sobra |
|---|---|---|---|---|
| Harina | 500 g (250 × 2) | 1 kg | **1** paquete | 500 g |
| Azúcar | 400 g | 1 kg | **1** bolsa | 600 g |
| Huevo | 8 pzas | caja de 12 | **1** caja | 4 pzas |
| Mantequilla | 450 g | barra de 225 g | **2** barras | 0 |

> **Importante:** el **precio del producto** sigue costeándose por **consumo proporcional** (250 g de harina = $5.50, no el paquete de $22). Lo de comprar paquetes completos es otro dato: "cuánto dinero necesito llevar al súper". Con varias recetas, el mismo ingrediente se suma entre ellas antes de redondear: 300 g + 400 g de harina = 700 g → **1** paquete de 1 kg, no 2.

**Plan de compras: cómo se hace** *(hecho el 2026-10-24: `core/compras.ts`, `contract/purchase.ts`, `app/plan-compras.tsx`)*

| Parte | Qué hace |
|---|---|
| **Motor (`core`)** | `planDeCompras(entradas)`: por cada receta, lleva cada línea a la unidad base del paquete (la conversión que ya usa `costoLinea`) y la multiplica por las veces. Suma por ingrediente entre recetas. Luego: paquetes = ⌈total / presentación⌉, sobra = paquetes × presentación − total, costo = paquetes × precio. Total a gastar = suma de costos; si a alguno le falta precio, el total va marcado como incompleto. Golden tests con el ejemplo de arriba y con dos recetas que comparten ingrediente |
| **Contrato y servicio** | `api.getPurchasePlan({ recetas: [{ id, veces }] })` → por ingrediente: nombre, necesitas ("700 g"; huevo comprado por kilo y usado por pieza: "8 pza (≈500 g)"), comprar ("1 × 1 kg"), sobra, costo o "—"; más el total y la lista de faltantes. Todo formateado en BACK (R3). Valida `veces ≥ 1` y que las recetas existan |
| **Pantalla (V12)** | Se abre con un ícono de carrito en el **encabezado de Recetas** (no desde Resultado). Arriba, las recetas elegidas con su contador "veces" y una ✕ para quitarla; "＋ Agregar receta" abre el buscador de recetas (marca "Ya agregada"). Abajo, "Qué comprar" y "A comprar: $208". Estado vacío: "Elige las recetas que vas a hacer" |
| **Compartir lista** | Manda la lista como texto (WhatsApp, notas) con `Share` de React Native (`expo-sharing` solo comparte archivos) |
| **VIP** | El botón es la función de pago; la "Compra inicial" de Resultado se queda gratis. Mientras no haya cobro, sin candado |
| **No incluye** | Guardar listas, marcar "ya lo tengo en casa" (sería inventario, D9), ni ajustar cantidades a mano |

**Estimación:** 8–10 h (motor y pruebas 2 h, servicio 1.5 h, pantalla y selector 4–5 h, compartir texto 1 h).

**Contador = veces** (decidido el 2026-10-24): "Pastel × 2" es hacer la receta completa dos veces. Con "piezas" saldrían medias recetas.

**Duplicar receta (v1.x):** en Resultado, menú o botón "Duplicar". BACK copia la receta y sus líneas en una transacción (`api.duplicateRecipe(id)` → `{ id }`): nombre "Pastel (copia)" (si ya existe, "(copia 2)"), mismas piezas, empaque, gastos fijos, ganancia y redondeo; **sin la foto**. Al terminar abre "Editar receta" de la copia para cambiarle el nombre y lo que haga falta. Cubre la mayoría de los casos de "variantes" (N1). Estimación: ~2 h con pruebas.

**Compartir + foto del producto (v1.x):**
- Foto **opcional** por receta (tomar foto o elegir de la galería); se reduce de tamaño al guardarla.
- Botón **Compartir** en la pantalla Resultado: genera una **imagen** (ficha) con foto, nombre, precio y datos del negocio, y la envía por WhatsApp, redes u otras apps.
- La ficha para clientes **no muestra costos ni ganancia** por defecto; el desglose de costos es una opción desactivada y marcada como "solo para ti".
- Los números de la ficha los entrega BACK (`api.getShareCard`); la UI solo los pinta (R3).

> ### 📌 NOTA PARA AGENTES — DECISIÓN PENDIENTE: ¿Variantes de receta?
> Antes de implementar o de cerrar el modelo de recetas, **evalúa si agregar variantes de receta es buena idea** (ej. mismo pastel en tamaño chico/mediano/grande, o con sabores distintos).
>
> **Contexto actual:** las variantes **no** están en el alcance. Hoy se cubren parcialmente con (1) **duplicar receta**, (2) el **número de piezas / unidad de venta** y (3) a futuro un multiplicador de lote y el plan de compras. Las sub-recetas quedan como posible mejora futura (D19, §20).
>
> **Preguntas a responder antes de decidir:**
> 1. ¿Duplicar la receta resuelve el 90% de los casos reales, o el usuario se ve obligado a mantener N copias que se desactualizan cuando cambia un ingrediente?
> 2. ¿Una variante es solo un **factor de escala** (×0.5, ×1, ×2) sobre la misma receta, o puede tener **ingredientes distintos**? (lo primero es barato; lo segundo se parece mucho a las sub-recetas)
> 3. ¿Cómo afecta al modelo (`recipe_variants`?), al contrato (`previewPricing` con `varianteId`), a las vistas (selector de variante en Resultado, en Home y en Compartir) y al plan de compras?
> 4. ¿Se rompe la regla de simplicidad de la v1 o el costo de mantenimiento supera el beneficio? ¿Conviene decidirlo **después** de usar la app con recetas reales?
>
> **Recomendación actual (puede cambiar):** no incluir variantes en v1; reevaluar tras usar la v1 con recetas reales. Si se hacen, empezar por la opción barata (factor de escala) y solo después considerar ingredientes distintos junto con sub-recetas.

---

## 6. Modelo de cálculo

> Todo esto se implementa **una sola vez** en `src/core` (BACK). La UI no replica estas fórmulas.

### 6.1 Reglas numéricas y fórmulas
- Dinero con librería decimal (`decimal.js` o `big.js`), **nunca** `number` flotante.
- Cantidades siempre se convierten a **unidad base** (g, ml, pza) antes de calcular. Dentro del volumen, medidas fijas: 1 taza = 240 ml, 1 cda = 15 ml, 1 cdita = 5 ml. Entre tipos distintos solo masa↔pieza con `piezas_por_kg` (1 pza = 1000 / piezas_por_kg g). Masa↔volumen y volumen↔pieza no se admiten (D28); la UI solo ofrece las unidades permitidas.
- Se mantiene precisión interna (4–6 decimales) y se **redondea solo al final** (resultado mostrado).
- Dinero guardado en BD como **entero en centavos** (D20); nunca como float. Porcentajes guardados como string decimal (`"60"`, `"12.5"`).
- Se costea con el **último precio de compra** del ingrediente; no se guarda historial (D51).
- Si a un ingrediente le **falta el precio**, el cálculo devuelve el costo parcial con `completo: false` y la lista de ingredientes sin precio.

```
costo_por_unidad_base   = precio_compra / cantidad_presentacion_en_base
                          (ej. harina 1 kg a $22  →  $22 / 1000 g = $0.022 / g)

Comprado por kilo, usado por pieza (D26):
  costo_por_pieza_ing   = (precio_compra / kg_presentacion) / piezas_por_kg
                          (ej. huevo 1 kg a $48, ≈16 pzas/kg  →  $48 / 16 = $3.00 por pieza)

costo_linea (normal)    = cantidad_usada_en_base × costo_por_unidad_base
                          (consumo proporcional: el resto del paquete se usa en otras recetas)

costo_linea (paquete completo, D29)
                        = ⌈cantidad_usada_en_base / cantidad_presentacion_en_base⌉ × precio_compra
                          (ej. leche condensada, lata de 387 g a $28: usar 200 g → 1 lata = $28;
                           usar 500 g → 2 latas = $56)

(Sin merma, D30.)

costo_ingredientes      = Σ costo_linea
costo_empaque           = empaque × piezas                           (D39; entero: piezas = 1)
costo_gastos_fijos      = gastos_fijos (pesos por receta, D23)
compra_inicial          = Σ costo_linea con paquete completo         (informativo, D41)

COSTO_TOTAL (lote)      = costo_ingredientes + costo_gastos_fijos + costo_empaque
costo_por_pieza         = COSTO_TOTAL / piezas            (piezas = lo que rinde la receta, D25)

(Sin mano de obra, D24: el trabajo se paga con la ganancia.)

Precio sugerido (markup sobre el costo):
  P = COSTO_TOTAL × (1 + ganancia%)         ej. C=100, ganancia 100% → P=200
```

**Orden de las operaciones:** 1. Costo → 2. markup → 3. **redondeo al final** (si está activado), sobre el precio que paga el cliente. Sin IVA ni comisión de plataformas (D31).
- Ganancia real tras redondear: `ganancia = P_redondeado − COSTO_TOTAL`; se muestra como monto y porcentaje sobre el costo ("+$337 (151.1% sobre tu costo)").

**Validaciones del motor (BACK rechaza con `fieldErrors`):**
- `ganancia% ≥ 0`.
- `gastos_fijos ≥ 0` · `empaque ≥ 0` · `piezas_por_kg > 0` (si existe) · sin ingredientes repetidos (D42) · por piezas ⇒ `piezas ≥ 2`, entero ⇒ `piezas = 1` (D38).
- `piezas ≥ 1`, `cantidad > 0`, `cantidad_presentacion > 0`.

**Ganancia por defecto (D24):** como el costo ya no incluye mano de obra, la ganancia tiene que pagar el trabajo. Chips **50 / 100 / 150 / 200 %** + personalizado; por defecto **100%** (cobrar el doble de lo que cuesta). *Validar estos valores en la investigación de competidores y hábitos de precio (§16).*

### 6.2 Unidad de venta

| Modo | Cálculo | Resultado |
|---|---|---|
| **Entero** | `P = COSTO_TOTAL × (1 + ganancia%)` → se redondea → **precio del lote** | Un solo precio |
| **Por piezas** (N piezas) | `P_pieza = (COSTO_TOTAL / N) × (1 + ganancia%)` → se redondea **por pieza** | Precio por pieza y total = N × precio redondeado |

- N = las **piezas o porciones** que rinde la receta (D25). Si en Resultado se cambia (ej. cortar 16 en vez de 12), al guardar se actualiza ese mismo dato de la receta; no existe un segundo campo.
- **Una sola ganancia por receta** para ambos modos (D35); si se quiere cobrar más por pieza, se sube la ganancia. La cajita por pieza se captura como una línea de empaque normal (Paso 3), no como "empaque extra por pieza".
- La app siempre muestra la **ganancia real** tras el redondeo.

### 6.3 Redondeo
- **Siempre hacia arriba** por defecto (para no perder margen), aplicado al **precio de lo que se vende** (la pieza o el entero), nunca al costo.
- **Siempre automático por tramos** (D32), según el precio antes de redondear. Lo único que se elige es si se redondea o no (switch "Redondear precio", activado por defecto, en Ajustes y por receta en Resultado):

| Precio antes de redondear | Se redondea hacia arriba a |
|---|---|
| `p < $50` | $1 |
| `$50 ≤ p < $500` | $5 |
| `p ≥ $500` | $10 |

- Los límites son **intervalos semiabiertos**: $50.00 exacto cae en el tramo de $5; $500.00 exacto cae en el de $10. Si el precio ya es múltiplo del tramo, no se mueve ($500 → $500).
- Los tramos son **fijos** (no se editan en v1); `src/core/redondeo.ts` ya los recibe como parámetro, así que hacerlos editables después no cambia el motor.
- Sin otros modos (fijo a $5/$10/$0.50, "al más cercano"): se quitaron por simplicidad (D32).

### 6.4 Ejemplo (pastel, rinde 12 piezas)
Ingredientes $180 + gastos fijos 10% de ingredientes $18 + empaque $25 = **COSTO_TOTAL $223**. Ganancia 150%:

- **Entero:** $223 × 2.50 = $557.50 → **$560** (tramo $10, porque $557.50 ≥ $500). Ganancia: $337 (151.1% sobre el costo).
- **Por piezas (12):** $223 / 12 = $18.58 × 2.50 = $46.46 → **$47 por pieza** (tramo $1). Las 12 piezas suman **$564**; ganancia $341 (152.9% sobre el costo). Que sumen un poco más que el entero es normal: vender por rebanada suele cotizarse algo más alto.
- **Con gastos fijos en modo monto** ($20 por lote): COSTO_TOTAL = $180 + $20 + $25 = $225 → entero $562.50 → **$570**.

> Este ejemplo es un **golden test** obligatorio (incluye el cruce de tramo en $500 y ambos modos de gastos fijos).

> **Nota (D1):** se usa solo markup porque es como piensa la mayoría de quienes venden productos caseros: "si me costó 100 y quiero ganar 20%, lo vendo en 120". La otra forma (margen sobre precio: P = C / (1 − m)) daría $125 y no se ofrece. La pantalla Resultado puede mostrar, como dato informativo, qué parte del precio es ganancia (ej. $20 de $120 = 16.7%).

### 6.5 Estrategia de pruebas
Como las pruebas las hace el propio desarrollador (D16), los tests automáticos del motor son la red de seguridad:
- **Golden tests (esenciales):** casos con respuesta conocida ("250 g de harina a $22/kg = $5.50"; el ejemplo de arriba; cada tramo de redondeo **y sus límites exactos** ($49.99, $50.00, $499.99, $500.00); ingredientes sin precio; empaque no contado dos veces; gastos fijos en modo % y en modo monto; huevo comprado por kilo y usado por pieza ($48/kg, 16 pzas/kg → 4 pzas = $12.00); "cobrar el paquete completo" (lata de 387 g a $28: 200 g → $28, 387 g → $28, 500 g → $56); redondeo desactivado (precio sin mover); validaciones).
- **Pruebas de migración (esenciales):** una base antigua con datos debe abrir y migrar sin perder nada tras una actualización; también al importar un respaldo de una versión anterior.
  - `expo-sqlite` es nativo y **no corre en Node/Vitest**. Por eso las migraciones (los mismos archivos `.sql` que genera `drizzle-kit`) se prueban en Vitest sobre **`better-sqlite3`** (o `node:sqlite`), con bases de ejemplo guardadas en `tests/fixtures/`.
  - Además, una prueba manual en el dispositivo antes de cada release: instalar la versión anterior, crear datos, actualizar y verificar.
- **Pruebas por propiedades (opcionales):** reglas que siempre deben cumplirse (ej. g → kg → g devuelve lo mismo; el total es la suma de las partes), probadas con muchos valores aleatorios; solo para conversión de unidades.
- Herramienta: Vitest sobre `src/core` (sin React) y sobre las migraciones con `better-sqlite3`.

---

## 7. Arquitectura sugerida y por qué

### Estilo: arquitectura hexagonal (ports & adapters), versión ligera

Es una arquitectura con nombre y autor: la propuso **Alistair Cockburn en 2005** y también se llama **Ports & Adapters** (puertos y adaptadores). Pertenece a la misma familia que **Clean Architecture** (Robert C. Martin) y **Onion Architecture** (Jeffrey Palermo): un núcleo con la lógica de negocio en el centro, y todo lo demás (UI, base de datos, servidor) conectado por los bordes.

- **"Hexagonal"** es solo un dibujo: un núcleo con varios lados por donde entran y salen cosas. No significa que tenga seis partes.
- **Puerto:** una interfaz que define qué se puede pedir. En este proyecto: `ApiClient`. Los repositorios no tienen interfaz propia (D44).
- **Adaptador:** la implementación concreta de un puerto. En este proyecto: `LocalApiAdapter` (en código, `createLocalApi` en `src/api/local/servicios.ts`) y, en v2, `HttpApiAdapter`.
- **Regla de oro:** las dependencias apuntan hacia el centro. `core` no sabe nada de React ni de SQLite; son ellos los que lo conocen a él.

**¿Popular o profesional?** Es profesional y estándar en backends empresariales; en el ecosistema React Native no es lo más común (lo habitual son carpetas por feature + hooks + React Query). Aquí se justifica por R1 y R3. Se usa una **versión ligera**: solo la ventanilla (`ApiClient`), la carpeta `core` y los repositorios; sin una clase o carpeta extra por cada caso de uso.

### ¿Qué es `LocalApiAdapter`? (analogía del restaurante)

- **La pantalla (UI)** es el mesero: toma pedidos y lleva platillos, no cocina.
- **La cocina** es donde se calcula y se guardan/leen los datos.
- **`ApiClient`** es la ventanilla por donde el mesero hace pedidos: una lista de lo que se puede pedir.
- **Un adaptador** es la cocina concreta que atiende esa ventanilla.

El mesero siempre pide igual; lo único que cambia es dónde está la cocina:

- **`LocalApiAdapter` (v1):** la cocina está **dentro del teléfono**. Lee SQLite, calcula y responde.
- **`HttpApiAdapter` (v2):** la cocina está **en un servidor**. Envía el pedido por internet y devuelve lo que responde.

```ts
// La ventanilla: lo único que la UI conoce
interface ApiClient {
  listRecipes(params): Promise<RecipeListPage>;
  previewRecipe(draft): Promise<RecipePricing>;
}

// v1: cocina dentro del teléfono
class LocalApiAdapter implements ApiClient {
  async previewRecipe(draft) {
    const ingredientes = await sqlite.getIngredients(draft.items);
    return calcularPrecio(draft, ingredientes);   // fórmulas de src/core
  }
}

// v2: cocina en el servidor
class HttpApiAdapter implements ApiClient {
  async previewRecipe(draft) {
    return fetch(`${URL}/recipes/preview`, { method: "POST", body: JSON.stringify(draft) })
      .then(r => r.json());
  }
}

// En la pantalla (igual en v1 y v2):
const resultado = await api.previewRecipe(draft);
```

Las pantallas **no cambian cuando llega la nube**; solo cambia qué adaptador se conecta. `calcularPrecio` vive en `core`, que más adelante también corre en el servidor.

**Cómo quedó en v1 (2026-10-15):** el ejemplo de arriba es ilustrativo; en código no hay clases.

```
Pantalla (src/app/…)        api.saveRecipe(draft)
   ▼
ApiClient (src/api/client.ts)          el contrato
   ▼
src/api/index.ts                       api = createLocalApi(createRepos(db))
   ▼
src/api/local/servicios.ts             valida (zod), aplica reglas, calcula con core   (pesos)
   ▼
src/db/repos/*.ts                      SQL con Drizzle, transacciones                  (pesos ↔ centavos)
   ▼
src/db/client.ts → calculadora.db
```

Cada capa solo conoce a la de abajo: las pantallas no saben de SQL, los servicios no saben de centavos y los repos no saben de reglas.

### Diagrama

```
┌──────────────────────────── APP MÓVIL (Expo / React Native) ────────────────────────────┐
│  UI (screens, componentes)  — solo pinta                                                │
│        │                                                                                 │
│  Hooks por vista (TanStack Query)  — pide datos de SU vista, cachea, invalida           │
│        │                                                                                 │
│  ApiClient (interfaz)  ◄── contrato: DTOs + esquemas zod (src/contract)                 │
│     ┌──┴───────────────────────────┐                                                    │
│     │ v1: LocalApiAdapter          │ v2 (VIP): HttpApiAdapter ─────────┐                │
│     │  (ejecuta core en proceso)   │  (fetch + JWT, solo suscriptores) │                │
│     └──┬───────────────────────────┘                                   │                │
│        │ core (servicios + motor de cálculo)                           │                │
│        │ SqliteRepositories (expo-sqlite + Drizzle)                    │                │
└────────┼────────────────────────────────────────────────────────────────┼────────────────┘
         ▼                                                               ▼
      SQLite local                                   ┌──────────── SERVIDOR (v2) ─────────────┐
                                                     │ Fastify + zod (valida contrato)        │
                                                     │ core (MISMO código: servicios+cálculo) │
                                                     │ PostgresRepositories (Drizzle)         │
                                                     └───────────────┬────────────────────────┘
                                                                     ▼
                                                                PostgreSQL
```

### Por qué esta arquitectura

| Decisión | Razón |
|---|---|
| **`core` independiente de UI y de BD** (cálculo, unidades, nombres) | Cumple R3 y permite correr el mismo código en el teléfono (v1) y en el servidor (v2). Una sola fuente de verdad para las fórmulas. Las reglas que usan la BD viven en `src/api/local/servicios.ts` |
| **Adaptadores intercambiables (`Local` / `Http`)** detrás de `ApiClient` | Cumple R1: v1→v2 sin tocar pantallas. También permite mockear la API en pruebas |
| **Contrato con esquemas zod** (`src/contract`) | Mismos tipos y validación en cliente y servidor; si un campo cambia, el compilador avisa en ambos lados |
| **Funciones por vista** + **TanStack Query** | Cumple R2: cada pantalla pide lo suyo, con caché e invalidación (sin paginación en v1, D43) |
| **Función `preview` sin guardar** | Permite costo en vivo mientras se escribe la receta sin duplicar fórmulas en la UI (R3) |
| **IDs UUID generados en cliente** (v4, D47) | Crear recetas offline sin colisiones; indispensable para sincronizar en v2 |
| **Columnas de sync al llegar la nube, no en v1** (D45) | En v1 solo complicaban cada consulta; agregarlas después es una migración con valores por defecto |
| **Servidor propio (Fastify) en vez de BaaS puro** (v2) | Los cálculos deben vivir en BACK (R3). Con un BaaS (Supabase/Firebase) tendrías que meter la lógica en funciones/RPC y quedar atado al proveedor. Con servidor propio reutilizas `core` tal cual |
| **PostgreSQL** (v2) | Dinero y relaciones encajan en relacional; escala bien y hay hosting barato/gratis para arrancar |

### Qué NO se recomienda (y por qué)
- **Calcular dinero en el componente "porque es solo una suma":** rompe R3 y obliga a mantener dos versiones de las fórmulas.
- **Cargar todo al abrir la app en un store global (Redux/Zustand con toda la BD):** rompe R2 y no escala.
- **AsyncStorage para datos de negocio:** sin consultas, sin migraciones, sin integridad. SQLite es lo correcto.
- **Firebase/Supabase como "backend" único:** viable para auth/almacenamiento, pero la lógica de cálculo quedaría fragmentada.
- **Identificar al suscriptor por ID de dispositivo:** ver §13.

---

## 8. Comparación con la app Tienda

Revisado el código de `S:\PROYECTOS\Tienda\mitienda`: **ya sigue gran parte de esta filosofía**, sin ponerle nombre. Equivalencias:

| En Tienda ya existe | En la calculadora se llama |
|---|---|
| `data/repositories/*.js` (SQL de lectura y guardado) | Repositorios SQLite (igual) |
| `data/consultas/reportes.js`: la pantalla pide un período y SQLite suma y agrupa; el comentario de `cargarReportes` ("Devuelve: porDia, flujo, top…") | Un **contrato por vista** (el comentario *es* un contrato) |
| `StoreContext` con `addSale`, `registrarAbono`… que calculan y guardan en una transacción | Servicios / casos de uso en `core` |
| `armarBarras`, `ordenarTop` (funciones puras de presentación) | Lo que sí puede hacer la UI |
| `cambios.js` + `consultaViva.js` (refrescar una pantalla al cambiar una tabla) | `invalidateQueries` de TanStack Query |
| `newId`, borrado lógico `deleted_at`, nota de `cambios.js` sobre sync en V2 | Columnas de sync / UUID desde v1 |
| Exportar/importar el archivo `.db` | Mismo sistema de respaldo (D11, ver §12.2) |

La regla R3 ya se cumple en espíritu: los componentes llaman a `addSale` o `registrarAbono` y esas acciones hacen el cálculo.

**Diferencias (lo que añade la calculadora):**

1. **Falta la ventanilla (`ApiClient`).** En Tienda las pantallas importan directamente `cargarReportes` o `StoreContext`; para pasar a nube habría que tocar cada pantalla. En la calculadora se pone una capa en medio (`api.getReports()` en lugar de importar `cargarReportes`).
2. **La lógica de negocio vive dentro de un componente de React** (`StoreContext`, que mezcla estado de pantalla con reglas como repartir abonos o devoluciones). En la calculadora las reglas irían en funciones puras en `core`, que se prueban sin React.
3. **Catálogo en memoria.** Tienda carga productos, clientes y config al arrancar; la calculadora pide los ingredientes por vista (R2).
4. Tienda es JavaScript y usa op-sqlite (por lo que dicen sus comentarios); la calculadora usa TypeScript + zod y expo-sqlite.

**Reutilización posible:** los patrones de la capa de datos de Tienda (cola `persistir`, `cambios.js`, `ids.js`, estructura de migraciones, exportar/importar `.db`) se pueden portar casi igual; `db.js` habría que adaptarlo porque el driver es distinto (op-sqlite vs expo-sqlite). Decisión pendiente (P16).

---

## 9. Stack tecnológico

### App móvil
| Pieza | Elección | Por qué |
|---|---|---|
| Framework | **React Native + Expo** (dev build, no Expo Go) + **TypeScript estricto** | Multiplataforma, EAS Build/Update. Dev build también necesario para RevenueCat en v2. Política de versiones en §9.1 |
| IDs | **`expo-crypto`** (`randomUUID()`, UUID v4) | Sin paquete `uuid` ni polyfill (D47) |
| Teclado | **`react-native-keyboard-controller`** | `KeyboardAwareScrollView` mantiene el campo enfocado arriba del teclado con edge-to-edge (D49) |
| Navegación | **expo-router** | Rutas por archivo, deep links, tabs + stacks sin boilerplate |
| Base local | **expo-sqlite** | Librería oficial de Expo y la más usada: ~419 mil descargas semanales frente a ~43 mil de op-sqlite (cifras aproximadas de snapshots de distinta fecha, 2026). Mantenida junto con cada SDK, menos fricción al actualizar |
| Consultas y migraciones | **Drizzle ORM** (+ `drizzle-kit`) | Esquema tipado en TypeScript, migraciones generadas, escape a SQL crudo para consultas complejas. Soporta expo-sqlite y op-sqlite, y en v2 se usa también con Postgres en el servidor |
| Datos por vista | **TanStack Query** | Fetch por pantalla, caché e invalidación; funciona igual con adaptador Local o Http |
| Formularios | **react-hook-form + zod** | Lista dinámica de ingredientes con validación |
| Listas | **FlashList** | Rendimiento en listas largas |
| Preferencias de UI | **MMKV** (opcional) | Onboarding visto; los datos de negocio van en SQLite |
| Respaldo `.db` (v1) | `expo-file-system` (API nueva: `File`, `Directory`, `Paths`), `expo-sharing` | Guardar en una carpeta, compartir y elegir el archivo a importar (`File.pickFileAsync`); sin `expo-document-picker` (§12.2) |
| Foto y Compartir (v1.x) | `expo-image-picker`, `expo-image-manipulator`, `react-native-view-shot`, `expo-sharing`, `expo-media-library` | Tomar/elegir foto, reducirla, generar la imagen de la ficha, compartirla y guardarla en galería. **Permisos:** usar el *photo picker* del sistema (no pide permiso de galería) y `expo-media-library` solo con permiso de **escritura**; Google Play restringe `READ_MEDIA_IMAGES` a apps cuya función central sea la galería |
| Estilos / UI | Tokens de diseño propios + componentes propios (alternativa: NativeWind o Tamagui) | Control visual y consistencia |
| Formato | `Intl.NumberFormat('es-MX')` (+ `expo-localization`) | Español MX desde el inicio. **i18next es opcional**: como la app es solo en español, los textos pueden vivir en un archivo `src/i18n/es-MX.ts` y migrar a i18next si algún día hay otro idioma |
| Calidad | ESLint, Prettier, **Vitest** (golden tests sobre `core`; repositorios y servicios sobre `better-sqlite3` con las migraciones reales), `expo-doctor`, `patch-package` (D50) | Ver §6.5 y §9.1 |
| Errores | **Sentry** (opcional, solo errores; **no** es analítica) | Decidir al publicar; implica aviso de privacidad |
| Builds | **EAS Build + GitHub Actions** | CI/CD |

**Alternativa a expo-sqlite:** op-sqlite (el que usa Tienda) tiene sentido si se necesita cifrado de la base (SQLCipher), extensiones o rendimiento extremo; para cientos de recetas la diferencia no se nota. Otras opciones como WatermelonDB traen su propio sistema de sync pero son más pesadas y atan el diseño.

**Costos de Drizzle:** requiere algo de configuración en Metro/Babel para empaquetar las migraciones en Expo; es otra herramienta que aprender; los esquemas de SQLite (`sqliteTable`) y Postgres (`pgTable`) no se comparten literalmente (casi iguales; las diferencias se esconden tras los repositorios).

### 9.1 Política de versiones del SDK de Expo (D21)

**El problema que evita:** cada versión de la app **Expo Go** solo abre proyectos de **un** SDK. Si el proyecto está en un SDK distinto al de la Expo Go instalada desde la tienda, aparece "Project is incompatible with this version of Expo Go". Además, las tiendas suelen ir atrasadas: en mayo de 2026 la Expo Go de las tiendas seguía en SDK 54 mientras el SDK estable ya era más nuevo.

**Estado a octubre de 2026:** SDK **57** estable (30-jun-2026, React Native 0.86, React 19.2); SDK **58** en beta (React Native 0.88), estable esperado semanas después del 15-sep-2026. Desde SDK 55 la **New Architecture es obligatoria**.

**Reglas:**
1. **No se usa Expo Go de la tienda.** Se desarrolla con un **development build** (`expo-dev-client`): es la propia app con sus módulos nativos, así que no depende de la versión de Expo Go publicada.
2. **Fijar el SDK al crear el proyecto:** el **último estable** ese día (si SDK 58 ya es estable, usar 58). Anotar el número exacto aquí y en el README del repo.
3. **Instalar dependencias siempre con `npx expo install <paquete>`** (no `npm install`), para obtener la versión compatible con el SDK.
4. **CI:** `npx expo install --check` y `npx expo-doctor` en cada PR; fallar el build si hay incompatibilidades.
5. **Actualizar un SDK a la vez** (57 → 58, nunca saltar varios), leyendo el changelog y probando migraciones de BD en el dispositivo.
6. **Compatibilidad con New Architecture:** verificar en React Native Directory / `expo-doctor` cada librería nativa (FlashList v2, MMKV, `react-native-view-shot`) antes de añadirla.
7. **Si alguna vez se quiere probar rápido con Expo Go en Android:** dejar que el CLI instale la versión correcta (`npx expo start` → tecla `a` con el teléfono conectado por USB/ADB), no la de Play Store.

**Cómo compilar el dev build en Windows:**
- **Local:** `npx expo run:android` (requiere Android Studio, Android SDK y JDK 17). Sin costo y sin límites.
- **EAS Build:** en la nube; el plan gratis tiene un límite mensual de builds. Útil para builds de producción y para iOS.

**Cambios del SDK 58 a tener en cuenta:** `File.write()` de `expo-file-system` pasa a ser asíncrono; `expo-sqlite` elimina LibSQL (no se usa); R8 (minificación) activado por defecto en builds release de Android (probar el build release, no solo el de desarrollo). Si se porta código de Tienda (P16), probablemente use la API vieja `expo-file-system/legacy`.

**Google Play:** desde el 31-ago-2026, las apps nuevas y las actualizaciones deben apuntar a **Android 16 (API 36)** o superior; el SDK elegido debe cumplirlo (los SDK 57/58 lo hacen por defecto; verificar `targetSdkVersion` en el build).

### Seguridad de dependencias
El 11 de mayo de 2026 hubo un ataque a la cadena de suministro de TanStack en npm (84 versiones maliciosas de 42 paquetes `@tanstack/*`, con robo de credenciales). Según TanStack, `@tanstack/query*` **no** fue comprometido, por lo que TanStack Query sigue siendo viable. Buenas prácticas para todo el proyecto: lockfile versionado, instalar con `npm ci` / `pnpm install --frozen-lockfile`, fijar versiones, revisar avisos de seguridad y no ejecutar instalaciones con secretos disponibles en CI sin necesidad. Fuentes: heise.de y The Register (mayo 2026).

### Backend (v2, referencia)
| Pieza | Elección | Por qué |
|---|---|---|
| Runtime / framework | **Node.js + Fastify** (+ `fastify-type-provider-zod`) | Rápido, tipado, mismo lenguaje que la app, reutiliza `core` |
| Base de datos | **PostgreSQL** (Neon / Supabase DB / Railway) + **Drizzle** | Relacional, migraciones, free tier para arrancar |
| Auth | **Inicio de sesión con Google** sobre Better Auth / Lucia (JWT + refresh), o Supabase Auth solo para identidad | Decisión abierta (P6) |
| Suscripciones | **Google Play Billing vía RevenueCat** (`react-native-purchases`) | Valida compras con Google, recibe renovaciones/cancelaciones y avisa al backend por webhook |
| Hosting | **Fly.io / Railway / Render** (contenedor Docker) | Barato (~5–10 USD/mes al inicio), escala vertical/horizontal |
| Observabilidad | Sentry + logs estructurados (pino) | Diagnóstico en producción |
| Contrato/documentación | OpenAPI generado desde los esquemas zod | Documentación y posibilidad de clientes futuros (web) |

---

## 10. Estructura del repositorio

### v1: un solo proyecto Expo (D15)

En v1 no hay servidor, así que dividir el código en paquetes separados añadiría configuración (workspaces, resolución de Metro) sin beneficio. `core` y `contract` viven como carpetas, con una regla de ESLint que impide a la UI importar `core`.

```
calculadora-precios/
├─ src/
│  ├─ app/                   # rutas/pantallas (expo-router); _layout.tsx aplica las migraciones
│  ├─ core/                  # motor de cálculo, redondeo, unidades, nombres (SIN React, Expo ni BD)
│  ├─ contract/              # DTOs + esquemas zod (los usan pantallas y BACK)
│  ├─ api/                   # client.ts (ApiClient) · index.ts (arma api = createLocalApi(createRepos(db)))
│  │  └─ local/servicios.ts  #   reglas de v1: validan, calculan con core y usan los repos [+ HTTP en v2]
│  ├─ db/                    # schema.ts (Drizzle) · client.ts (conexión) · ids.ts · dinero.ts (pesos ↔ centavos)
│  │                         #   respaldo.ts (exportar / importar .db, §12.2)
│  │  └─ repos/              #   repositorios SQLite: reciben `db`, solo leen y escriben (D44)
│  ├─ features/              # componentes por vista (recipes, ingredients, pricing)
│  ├─ ui/                    # design system: tokens, botones, campos, Toast…
│  └─ seed/                  # sugeridos.ts (sin precio, D14) · ejemplos.ts (solo desarrollo, D48)
├─ drizzle/                  # migraciones generadas por drizzle-kit (no se editan a mano)
├─ patches/                  # parches de patch-package (D50)
└─ tests/                    # Vitest: core, repos y servicios (better-sqlite3 + migraciones reales)
```

Al cambiar `src/db/schema.ts`: `npx drizzle-kit generate --name <nombre>` crea la siguiente migración y la app la aplica sola al abrir.

### v2: se extraen paquetes y se añade el servidor

Cuando exista el servidor (F7), `core` y `contract` se mueven a paquetes (como `core` no depende de React, solo se mueven carpetas):

```
calculadora-precios/
├─ apps/
│  ├─ mobile/                # la app de v1
│  └─ server/                # Fastify + repositorios Postgres
├─ packages/
│  ├─ core/
│  └─ contract/
└─ pnpm-workspace.yaml
```

Regla de dependencias (v1 y v2): **`core` no depende de nadie**; la UI **no importa `core`** directamente (solo `ApiClient` + `contract`). Se refuerza con ESLint (`no-restricted-imports`).

---

## 11. Contrato por vista

### Qué es (explicado para v1)

En v1 **no hay internet ni servidor**: un "contrato" es el acuerdo de qué datos manda una pantalla y qué datos recibe. Es una llamada a una función de `api` (adaptador local, `src/api/local/servicios.ts`). Los "endpoints" de v2 son solo nombres lógicos para cuando llegue la nube.

Se escribe una vez como código (tipos y validaciones zod en `src/contract`), lo que da desde v1:
- Poder diseñar pantallas con datos falsos antes de tener la base de datos.
- Errores de forma de datos detectados por el compilador.
- La misma forma de datos viajando por internet en v2.

**Principio R2:** cada pantalla consume **solo** lo suyo (Ajustes no carga recetas). Las respuestas ya traen los montos calculados; la UI los pinta. Las listas llegan completas y se filtran en el teléfono (D43).

### Ejemplo: pantalla "Nueva receta" (costo en vivo)

**La pantalla manda solo datos, sin calcular nada:**
```ts
api.previewRecipe({
  nombre: "Pastel de chocolate",
  piezas: 12,
  gastosFijos: null,            // null = usar el de Ajustes (ej. 10% de ingredientes)
  items: [
    { ingredienteId: "ing_harina", cantidad: 250, unidad: "g" },
    { ingredienteId: "ing_huevo",  cantidad: 4,   unidad: "pza" }
  ]
})
```

**`LocalApiAdapter`** lee los precios de SQLite, convierte unidades, calcula y responde.

**La pantalla solo pinta lo recibido** (ejemplo con 2 ingredientes; cada monto sigue la convención `Money` de abajo):
```ts
// type Money = { amount: string; currency: "MXN"; display: string }
{
  completo: true,               // false si algún ingrediente no tiene precio
  faltantes: [],                // ids de ingredientes sin precio
  lineas: [
    { nombre: "Harina", cantidad: "250 g",
      costo: { amount: "5.50",  currency: "MXN", display: "$5.50" } },
    { nombre: "Huevo",  cantidad: "4 pza", nota: "≈16 pzas por kg (estimado)",
      costo: { amount: "12.00", currency: "MXN", display: "$12.00" } }
  ],
  costoIngredientes: { amount: "17.50",  currency: "MXN", display: "$17.50" },
  gastosFijos:       { amount: "1.75",   currency: "MXN", display: "$1.75" },   // 10% de ingredientes
  gastosFijosModo:   "porcentaje",
  costoEmpaque:      { amount: "0.00",   currency: "MXN", display: "$0.00" },
  costoTotal:        { amount: "19.25",  currency: "MXN", display: "$19.25" },
  costoPorPieza:     { amount: "1.60",   currency: "MXN", display: "$1.60" }
}
```

### Funciones por vista en v1

Como quedaron en `src/api/client.ts` (2026-10-15). El ejemplo de arriba es del diseño original.

| Vista | Función que llama | Qué recibe |
|---|---|---|
| Home (lista de recetas) | `api.listRecipes()` | Todas las recetas con costo, precio, faltantes y aviso `precioCambio` (D43, D46) |
| Editar receta — cargar | `api.getRecipe(id)` | Datos **editables** de la receta |
| Nueva/Editar receta — costo en vivo | `api.previewRecipeCost(items)` (con *debounce*) | Costo por línea, total de ingredientes y faltantes, sin guardar |
| Nueva / Editar receta — guardar | `api.saveRecipe(draft)` · `api.updateRecipe(id, draft)` | `{ id }` / nada |
| Selector de ingrediente | `api.listIngredients()` · `api.listSuggestedIngredients()` | Ingredientes propios con costo por unidad; sugeridos que aún no se tienen |
| Crear ingrediente — anti-duplicados | `api.findIngredientMatch(nombre)` | Ingrediente con el mismo nombre o uno parecido |
| Crear ingrediente desde la receta | `api.saveIngredient(datos)` | Ingrediente guardado en BD al momento (D22) + sus `unidadesPermitidas` (D28) |
| Resultado | `api.getPricing(recetaId)` | Desglose completo y precio sugerido; quita el aviso "precio cambió" |
| Resultado — simulador | `api.previewPricing(recetaId, { gananciaPct, redondear })` | El mismo desglose con otra ganancia o redondeo, sin guardar |
| Resultado — guardar | `api.saveSaleOptions(recetaId, { gananciaPct, redondear })` | Nada (validado con `pricingOptionsSchema`) |
| Ingredientes (catálogo) | `api.listIngredients()` | Lista con costo por unidad y nº de recetas que lo usan |
| Detalle de ingrediente | `api.getIngredient(id)` | Datos, nota de piezas por kilo y recetas que lo usan |
| Editar / eliminar ingrediente | `api.updateIngredient(id, datos)` · `api.deleteIngredient(id)` | `{ recetasAfectadas }` (solo marca recetas si cambió precio o paquete) / nada (falla si alguna receta lo usa) |
| Eliminar receta | `api.deleteRecipe(id)` | Nada; sus líneas y su foto se borran en cascada |
| Ajustes | `api.getSettings()` / `api.updateSettings()` | Negocio, ganancia por defecto, redondear (sí/no), gastos fijos por defecto |

Las unidades no tienen función: viven en `core/unidades.ts`. La sección "Desarrollo" usa `desarrollo.cargarEjemplos()` / `desarrollo.borrarTodo()` de `@/api`, fuera de `ApiClient` (D48).
| *(v1.x)* Foto del producto | `api.saveRecipeImage(recetaId, imagen)` · `api.removeRecipeImage(recetaId)` · `api.getRecipeImage(recetaId)` | Guardar (reducida), quitar y leer la imagen |
| *(v1.x)* Compartir | `api.getShareCard(recetaId, opciones)` | Textos y números ya formateados para pintar la ficha, según lo que el usuario decida incluir |
| *(v1.x)* Duplicar receta | `api.duplicateRecipe(recetaId)` | `{ id }` de la copia (§5.1) |
| *(v1.x, VIP)* Plan de compras | `api.getPurchasePlan({ recetas: [{ id, veces }] })` | Por ingrediente: necesitas, comprar (paquetes × presentación), sobra, costo; total a gastar y faltantes (D52, §5.1) |

**Respaldo (exportar/importar `.db`):** es una operación del dispositivo sobre el archivo, **no pasa por `ApiClient`**. En v2 la nube lo complementa (ver §12.2).

**Convenciones:** dinero en la respuesta como `Money = { amount: "560.00", currency: "MXN", display: "$560.00" }` (`amount` como string decimal, `display` ya formateado); errores con formato único (`code`, `message`, `fieldErrors`).

### Referencia v2 (se analizará después)

En v2 las mismas funciones se traducen a endpoints HTTP (`GET /recipes`, `POST /recipes/preview`, `GET /recipes/:id/pricing`, `PUT /ingredients/:id`, `GET/PUT /settings`, etc.), versionados (`/v1`) y con idempotencia en escrituras. Se añaden `POST /auth/*`, `GET /me` y `POST /sync/push` · `GET /sync/pull?since=` (ver §13).

---

## 12. Modelo de datos y respaldo

### 12.1 Modelo de datos

Esquema de v1 tal como está en `src/db/schema.ts` (la fuente de verdad; 2026-10-15). `id` es UUID v4 en texto (D47); fechas en texto ISO; dinero en centavos (D20); cantidades decimales en texto ("0.5"). Sin `version` ni `deleted_at` en v1 (D45); en v2 se agregan con `user_id`.

```
settings            (id = 1 fila única, nombre_negocio [''], contacto [''], moneda ['MXN'],
                     ganancia_default_pct [100], redondear [true], gastos_fijos_centavos [0], updated_at)
                     -- la fila se crea al guardar Ajustes por primera vez; antes, BACK usa los valores por defecto
                     -- moneda: dato interno, siempre MXN en v1 (no aparece en Ajustes)
                     -- sin IVA/comisión (D31), tramos fijos (D32), piezas iniciales = 1 (D33), solo tema claro (D34)

ingredients         (id, created_at, updated_at, nombre, unidad_compra, cantidad_presentacion,
                     precio_compra_centavos NULL, piezas_por_kg NULL, unidad_habitual)
                     -- sin merma_pct (D30) ni densidad_g_ml (D28)
                     -- precio_compra_centavos NULL = "falta precio"
                     -- piezas_por_kg: estimación (sugerido), ej. huevo ≈ 16 (D26)
                     -- sin historial de precios (D51)

recipes             (id, created_at, updated_at, nombre, notas [''],
                     vender_por_piezas [false], piezas [1],
                     empaque_centavos [0], gastos_fijos_centavos [0],
                     ganancia_pct, redondear, precio_cambio [false])
                     -- entero: piezas = 1; por piezas: piezas ≥ 2 (D38); empaque × piezas (D39)
                     -- ganancia y redondeo se copian de Ajustes al crearla
                     -- sin estado borrador (D40)
                     -- precio_cambio: aviso "precio de insumo cambió" (D46)

recipe_items        (id, recipe_id → recipes ON DELETE CASCADE, ingredient_id → ingredients (sin cascade),
                     cantidad, unidad, cobrar_paquete_completo [false], orden)
                     -- UNIQUE (recipe_id, ingredient_id): sin repetidos (D42)
                     -- sin cascade al ingrediente: la base no deja borrar uno que una receta usa
                     -- al editar la receta, sus líneas se borran y se vuelven a insertar
                     -- si algún día hay sub-recetas: columna subrecipe_id NULL (§20)

recipe_images       (recipe_id → recipes ON DELETE CASCADE, imagen_base64, ancho, alto, updated_at)
business_logo       (id = 1 fila única, imagen_base64, ancho, alto, updated_at)
```

*Para después:* `sync_outbox (id, entidad, entidad_id, operacion, payload, intentos, creado_en)` en v2. Las unidades no son tabla: viven en `core/unidades.ts`. El plan de compras no tiene tabla: se arma cada vez (D52).

*Candidatas VIP (v2.x), no necesarias para v1:* `purchases` (registro de compras: ingrediente, cantidad, precio, fecha, proveedor).

> **NOTA PARA AGENTES (N2) — imagen del producto y respaldo `.db`:** como el respaldo es el archivo `.db` directo (D11), una foto guardada como archivo suelto **no viajaría** en el respaldo. Por eso se propone guardar la foto **dentro de SQLite**, reducida (ej. máx. ~1024 px, JPEG ~80%, y una miniatura de ~200 px para las listas), en una tabla aparte (`recipe_images`) para que Home no cargue imágenes pesadas (R2). **Validar en la prueba de concepto:** soporte de BLOB en expo-sqlite + Drizzle (el modo `buffer` de Drizzle usa `Buffer`, que no existe en React Native; alternativas: SQL crudo con `Uint8Array` o guardar base64 como texto, ~33% más grande) y el tamaño del respaldo con muchas fotos.

**Decisiones de datos:**
- **Los totales no son la fuente de verdad:** se calculan al leer (barato con SQLite/Postgres) y no se guardan. Cambiar el precio de la harina "recalcula todo" sin migraciones ni jobs.
- **Migraciones versionadas** (Drizzle) desde la primera tabla: `drizzle-kit generate` las escribe en `drizzle/` y `useMigrations` las aplica al abrir la app. Nunca se edita una migración ya publicada; cada cambio es una nueva (ej. `0001_sin_meta.sql`).
- **Una sola fuente de la versión del esquema:** `PRAGMA user_version`, que la app escribe tras aplicar las migraciones (igual al número de migraciones, `VERSION_ESQUEMA`). Se usa para validar respaldos importados (§12.2). No se guarda una copia en `settings`.
- **Llaves foráneas:** `PRAGMA foreign_keys = ON` al abrir la conexión (`src/db/client.ts`); SQLite no las revisa si no se activa.
- **Moneda:** todos los montos son MXN en v1; `settings.moneda` define la moneda de la base completa (no se mezclan monedas en una misma base). Si en el futuro hay multi-moneda, se añade `currency` por monto (P12).
- **Aviso "⚠ Precio de insumo cambió" (Home):** al actualizar el precio de un ingrediente, la misma transacción pone `recipes.precio_cambio = true` en las recetas que lo usan. Desaparece al abrir el Resultado de esa receta (BACK lo regresa a `false`) (D46).
- Índices: `recipes(nombre)`, `ingredients(nombre)`, `recipe_items` único `(recipe_id, ingredient_id)`.
- Si hay variantes en el futuro, se decidirán según la nota N1 (§5).

### 12.2 Respaldo: exportar / importar el archivo `.db` (D11)

**Hecho (2026-10-15)** en `src/db/respaldo.ts`, con filas en Ajustes → "Mis datos". Mismo flujo que la app Tienda (ver §8). No pasa por `ApiClient` (§11).

- **Exportar:** `VACUUM INTO` genera en la caché `Calculadora-respaldo-AAAA-MM-DD.db`. No se copia el archivo tal cual: los últimos cambios pueden seguir en el `-wal`; `VACUUM INTO` los incluye y compacta. Luego el usuario elige **Compartir** (`expo-sharing`) o **Guardar** (`Directory.pickDirectoryAsync()` + `createFile()` de `expo-file-system`: elige la carpeta y ahí se crea el archivo).
- **Versión del esquema:** al abrir, después de las migraciones, la app escribe `PRAGMA user_version` = número de migraciones (`VERSION_ESQUEMA` en `src/db/client.ts`). `VACUUM INTO` la conserva dentro del respaldo.
- **Importar, paso 1 (revisar, sin tocar los datos):** `File.pickFileAsync()` → se leen los **bytes** del archivo y la copia se abre **en memoria** con `deserializeDatabaseSync(bytes)`. Se valida:
  1. Cabecera de SQLite válida (`SQLite format 3`).
  2. `PRAGMA user_version`: si es más nueva que la app, se rechaza ("actualízala"); si es más vieja, se **migra** en memoria con `migrate()` de Drizzle (las mismas migraciones de la app).
  3. Existen las tablas de la calculadora y `PRAGMA quick_check` = `ok`.

  Se muestra un resumen (negocio, recetas, ingredientes) y se pide confirmación ("¿Importar?" si la app está vacía, "¿Reemplazar?" si no).
- **Importar, paso 2 (reemplazar):** en **una** transacción, `DELETE` de cada tabla (hijos primero) e `INSERT` de las filas de la copia, con las columnas de esta app. Todo o nada.
- **Por qué en memoria y no un archivo temporal + `ATTACH`:** se probó primero así (como Tienda) y falló en el teléfono. La copia escrita en caché se abría vacía (versión 0, sin tablas), por la caché de conexiones por ruta de expo-sqlite y/o `-wal` viejos junto al temporal. Con los bytes en memoria no hay ruta, temporal ni `-wal`. **No volver al archivo temporal.**
- **Copia automática antes de reemplazar:** si hay datos, se guardan con `VACUUM INTO` en documentos (`antes-de-importar.db`; documentos y no caché, porque Android puede vaciar la caché). Aparece "Volver a tus datos del …", que se revisa e importa como cualquier respaldo (y guarda los datos actuales a su vez). "Borrar todo" (Desarrollo) también lo borra.
- **Temporales:** las copias exportadas se borran al abrir la app y antes de cada exportación (nunca justo después de compartir: la app que recibe puede seguir leyendo).
- **Importar reemplaza todo:** no mezcla datos. Se avisa con claridad y se pide confirmación.
- **Pendiente de probar:** importar un respaldo de una versión anterior del esquema. Hoy todos son de la versión actual; probarlo al crear la próxima migración (ver §0).
- **Sin recordatorio de respaldo** por ahora (Tienda lo tiene; aquí no hay ventas que contar).
- Las fotos (v1.x) viajan dentro del `.db` (N2).
- En v2 la nube (VIP) añade respaldo automático; el `.db` sigue sirviendo para usuarios gratis.

### 12.3 Ingredientes semilla (sugeridos), sin precio (D14)

- Se distribuyen en `src/seed/sugeridos.ts` con: nombre, unidad de compra, unidad habitual de uso y **piezas por kilo aproximadas** (para lo que se compra por kilo y se usa por pieza: huevo ≈ 16, limón, plátano, etc.). **Sin precios** (cada lugar tiene precios distintos). Hoy son 8 de ejemplo; la lista real sale de la investigación (§16).
- No confundir con `src/seed/ejemplos.ts`: recetas e ingredientes de prueba que solo se cargan desde la sección "Desarrollo" de Ajustes (D48).
- No se precargan en la base: aparecen en el selector como **"Sugeridos"**. Al usar uno por primera vez, la app abre el formulario "¿Cuánto pagaste?" (presentación y precio) y lo crea en la base del usuario.
- Mientras un ingrediente no tenga precio, las recetas muestran "falta precio" y el costo se marca como incompleto.
- **Qué ingredientes incluir** queda como investigación (ver §16).

---

## 13. Suscripción VIP (desde v1) y nube (v2, en duda)

### 13.0 VIP local con RevenueCat (D58–D61, 2026-10-24)

La app sale a Google Play **con suscripción desde el primer despliegue**, sin servidor propio ni cuenta de usuario. Se hace **antes del cierre de v1**.

- **Librería:** `react-native-purchases` (RevenueCat), la más usada en React Native y una de las dos que recomienda Expo. Valida las compras con Google en sus servidores, maneja renovaciones, cancelaciones, gracia y "restaurar compras", y guarda el último estado sin internet. Requiere dev build (ya se usa, D21).
- **El estado VIP NO se guarda en SQLite:** el respaldo `.db` viaja completo (D11); si importar un respaldo diera VIP, cualquiera lo compartiría. Lo da RevenueCat (ligado a la cuenta de Google del teléfono). Sin migraciones.
- **Dónde va el código:** `src/features/suscripcion/` (inicia RevenueCat en el layout raíz, hook `useVip()`), pantalla `src/app/vip.tsx` (beneficios, precio que da Play, suscribirse, restaurar, texto de renovación automática) y fila "Tu suscripción" en Ajustes (estado, administrar en Play, **ID para soporte** copiable).
- **Candados en la UI** (🛒, 🏷️, plantillas) y **el límite de recetas en BACK** (`saveRecipe`, `duplicateRecipe`): `createLocalApi` recibe una función `esVip()`, que en pruebas se simula.
- **Regalar VIP (ej. familia, soporte):** desde el panel de RevenueCat, "Grant" de un *promotional entitlement* al ID de esa persona (por eso se muestra en Ajustes), por un tiempo o de forma indefinida. No pasa por Google ni cobra. Si desinstala, su ID anónimo cambia y hay que volver a darlo. **Nada de códigos secretos dentro de la app** (Google puede considerarlo funcionalidad oculta).
- **Revisión de Google:** si hay funciones detrás de una suscripción, Play Console → Contenido de la app → **Acceso a la app** pide instrucciones (en inglés) para que el revisor llegue a ellas. Opciones a confirmar al publicar: un código promocional de Google Play para la suscripción, válido durante la revisión, o explicar la prueba gratis de 7 días. Además, una lista de qué es gratis y qué es VIP.

**Estimación:** 10–14 h de código + configurar Play Console y RevenueCat + probar compras en un canal de prueba (las compras no se pueden probar en el dev build normal).

### 13.1 Nube: modelo de datos y sync offline-first (v2, en duda)

Como el uso gratuito es 100% local, el **SQLite local nunca desaparece**; la nube se suma encima solo para suscriptores.

1. La app sigue escribiendo en SQLite y deja el cambio en `sync_outbox`.
2. Con red **y suscripción activa**, `POST /sync/push` envía el outbox; el servidor valida, aplica y responde con la `version` autoritativa.
3. `GET /sync/pull?since=<cursor>` trae cambios hechos desde otros dispositivos.
4. **Conflictos:** *last-write-wins* por registro con `version`/`updated_at` del servidor (suficiente para uso individual). Los borrados son lógicos.
5. **Cálculos (R3):** con red, los hace el servidor; sin red, el adaptador Local ejecuta **el mismo `core`**. Para la UI no cambia nada.
6. **Versionado del motor (nota para v2):** una app sin actualizar podría calcular distinto que un servidor con fórmulas nuevas. Mitigación: `engineVersion` en las respuestas, que el servidor sea la autoridad al sincronizar y exigir una versión mínima de la app. En v1 no se guarda (D51).

*Alternativas de sync a investigar:* PowerSync, ElectricSQL, WatermelonDB sync, o outbox propio (suficiente para cientos de recetas por usuario).

**Escalabilidad:** `user_id` en toda tabla + índices `(user_id, updated_at)`; servidor sin estado (JWT); paginación por cursor y consultas por vista; rate limiting; límites por plan aplicados en BACK; migraciones en el pipeline; backups automáticos de Postgres.

### 13.2 Plan gratis vs VIP

**Principio (D10):** la calculadora básica siempre es gratis. Lo VIP son extras.

**Desde v1 (D59–D61):**

| Gratis | VIP — $40 MXN al mes o $300 al año, 7 días gratis en ambos |
|---|---|
| Calculadora completa, local, offline; respaldo `.db`; Tu precio (D54); recordatorio de respaldo | |
| **Hasta 10 recetas** (candado suave, D59) | **Recetas ilimitadas** |
| "Compra inicial" de una receta en Resultado (D41) | **Lista del súper** con una o varias recetas (D52) |
| Ingredientes y su precio uno por uno | **Actualizar precios rápido** (D55) |
| Compartir con la plantilla **Fiesta** | Plantillas **Vitrina** y **Etiqueta** |

**Para después (sin decidir):** respaldo y sincronización en la nube (v2, en duda), registro de compras → costo promedio, pago único "de por vida".

**Sobre el stock de ingredientes (D9):** no se recomienda como función central. El dolor de esta app es "¿cuánto cobro?", no "¿cuánta harina me queda?"; el inventario exige capturar cada compra y cada uso, y los usuarios caseros suelen abandonarlo (un stock desactualizado no sirve). Además se solapa con la app Tienda y con la idea 02, donde sí es natural. El *plan de compras* y el *registro de compras* dan el valor con menos fricción.

### 13.3 Cómo sabe la app que alguien está suscrito

**La suscripción vive en la cuenta de Google del usuario, no en el dispositivo ni en la app.** Por eso, al desinstalar y reinstalar **no se paga otra vez**, siempre que use la misma cuenta de Google. Cambiar de teléfono tampoco cuesta.

- **Google Play es la fuente de verdad** de que alguien pagó. La app le pregunta a Google (restaurar compras).
- **Identificar al suscriptor por ID de dispositivo: NO.** Cambia o se reinicia al formatear, no sirve con varios dispositivos y Google Play restringe el uso de identificadores de dispositivo para esto.
- **Pagar y tener datos en la nube son dos problemas distintos:** saber si pagó lo responde Google; saber de quién son los datos en el servidor requiere una **identidad (cuenta)**. Por eso la nube necesita cuenta, pero **solo quien se suscribe** la crea. El usuario gratis nunca ve un login (D6, D7).

**Flujo recomendado al activar la nube:**

```
Usuario gratis ──► 100% local, sin cuenta, sin login

Toca "Activar respaldo en la nube"
  1. Paywall → paga con Google Play
  2. "Continuar con Google" (un toque) → se crea su cuenta
  3. La app vincula la compra con esa cuenta (RevenueCat: logIn con el id de usuario del backend)
  4. El backend confirma que la suscripción es válida
  5. La app sube su SQLite local al servidor (primer sync; los UUID evitan choques de IDs)
```

**El backend no le cree a la app** (cualquiera podría modificarla y decir "soy VIP"): verifica directo con Google. Se recomienda **RevenueCat**, que valida con Google, recibe renovaciones y cancelaciones y avisa al backend por **webhook**. El backend guarda "este usuario es VIP hasta tal fecha" y **él decide** si permite sincronizar. Las funciones locales no importan tanto si alguien las salta (no cuestan dinero); la nube sí, por eso se verifica en el servidor. Alternativa manual (más trabajo y casos raros): guardar el token de compra, consultar la API de Google Play y recibir notificaciones en tiempo real.

*Revisar precios y límites del plan gratuito de RevenueCat antes de decidir.*

### 13.4 Qué pasa al desinstalar o vencer

| Situación | Resultado |
|---|---|
| **Usuario gratis** desinstala | Pierde sus datos locales (SQLite se borra con la app), salvo que haya exportado un respaldo `.db`. Es el mejor argumento de venta de la nube: "no pierdas tus recetas" |
| **Suscriptor** reinstala | Inicia sesión con Google; su suscripción se reconoce (no paga de nuevo) y sus datos bajan de la nube |
| **Suscripción vencida (v1)** | Nada se borra. Todas las recetas siguen funcionando (ver, editar, compartir); con 10 o más no se pueden crear ni duplicar (D59). Lista del súper, Actualizar precios y las plantillas VIP se bloquean; la ficha vuelve a Fiesta |
| **Suscripción vencida (v2, nube)** | Los datos locales siguen funcionando. La nube pasa a solo lectura o a periodo de gracia (decisión pendiente, P14) |
| **Nuevo teléfono, mismo usuario** | Inicia sesión, restaura compras y hace *pull* |
| **Instalación nueva con datos locales y datos en nube** | Se fusionan por UUID (last-write-wins); mostrar un resumen antes de confirmar |

Google Play ofrece **periodo de gracia** y **cuenta en espera** para cobros fallidos: conviene activarlos para no perder suscriptores por una tarjeta que falla un día.

### 13.5 Requisitos para publicar la suscripción (antes del cierre de v1)
- Cuenta de desarrollador de Google Play con **perfil de comerciante**, y la suscripción con dos planes base (mensual $40, anual $300) y oferta de 7 días gratis en ambos. Activar periodo de gracia y cuenta en espera.
- Proyecto en RevenueCat (entitlement "vip", oferta con los dos planes) conectado a Play con una cuenta de servicio.
- `react-native-purchases` (RevenueCat), que funciona en Expo con *development build*, no en Expo Go.
- Subir la app a un canal de prueba y agregar **testers de licencia** para probar compras.
- **Acceso a la app** para el revisor (ver §13.0) y formulario de **seguridad de datos** (datos de compra que maneja RevenueCat).
- Cuentas personales nuevas: Google pide una prueba cerrada con testers por un periodo antes de producción (verificar números al publicar).
- **Eliminar cuenta y datos desde dentro de la app**: solo si algún día hay cuentas (v2).
- Pruebas claras: pagar → desinstalar → reinstalar → restaurar; cancelar; vencimiento; cobro fallido.
- Aviso de privacidad (LFPDPPP en México) al guardar datos en la nube.
- Si más adelante se publica en iOS, RevenueCat unifica ambas tiendas bajo la misma cuenta.

---

## 14. Vistas y diseño sugerido

**Leyenda:** los elementos marcados *(v1.x)* se construyen después de la v1; el resto es v1. Las pantallas se diseñan ya con su espacio previsto para que añadirlos no cambie el diseño.

### 14.1 Lineamientos de diseño

- **Tono visual:** limpio y confiable (maneja dinero), con la misma estética que la app Tienda (D27).
- **Paleta (tokens en `src/ui/theme.ts`; solo tema claro en v1, D34):**
  - Primario: azul `#0088ff`
  - Fondo: gris claro `#F5F5F5`
  - Superficie/tarjetas: blanco `#FFFFFF` · bordes `#EEEEEE`
  - Texto: `#1A1A1A` · secundario `#7A7C80` · tenue `#999999`
  - Ganancia/positivo: verde `#2E9E5B` · Alerta/falta precio: naranja `#FC9E3A` · Error: rojo `#D9534F`
  - Pestaña activa: fondo `#CDFEF9`
- **Íconos:** `lucide-react-native` (grosor 2), envueltos en `src/ui/icons.tsx`.
- **Tipografía:** Plus Jakarta Sans o Inter; **números tabulares** (`tabular-nums`); el **precio sugerido** va en tamaño grande (32–40 pt) como protagonista.
- **Componentes base:** tarjetas con radio 12 (`radius.md`), FAB para "Nueva receta", *bottom sheets* para selectores, chips de ganancia (50 / 100 / 150 / 200 / personalizado), selector segmentado "Entero | Por piezas", *stepper* para el formulario largo, *swipe* para eliminar/duplicar.
- **Interacción:** objetivos táctiles ≥ 44 pt, teclado numérico para cantidades, estados vacíos con ilustración y llamada a la acción, *skeletons* de carga, feedback háptico leve al guardar.
- **Accesibilidad:** contraste AA, tamaños de fuente escalables, etiquetas para lectores de pantalla en cifras.
- **Microcopy en español MX:** "¿Cuánto debo cobrar?", "Lo que te cuesta hacerlo", "Tu ganancia".

### 14.2 Navegación

Tabs inferiores: **Recetas · Ingredientes** (solo 2). **Ajustes no es pestaña:** se abre con el ícono ⚙️ del encabezado y aparece como *stack* encima de las tabs. Ya no hay pestaña de Gastos: los gastos fijos por defecto viven en Ajustes y se pueden cambiar en cada receta (D23). Crear/editar receta, Resultado, Compartir *(v1.x)* y Plan de compras *(v1.x, se abre con el carrito del encabezado de Recetas)* son *stacks* encima de las tabs.

### 14.3 Vistas

#### V1. Onboarding (solo primera vez, 3 pantallas)
```
Pantalla 1                   Pantalla 2                   Pantalla 3
┌────────────────────┐   ┌──────────────────────┐   ┌──────────────────────┐
│  [ilustración]     │   │ Tu ganancia          │   │ Tu negocio           │
│  Cobra lo justo    │   │ ¿Cuánto quieres      │   │ Nombre (opcional)    │
│  por lo que haces  │   │ ganar sobre lo que   │   │ [ Pastelería Luna  ] │
│  Calcula el precio │   │ te cuesta?           │   │                      │
│  de tus productos  │   │ [50][100✓][150][200] │   │ Aparecerá en lo que  │
│  con todos tus     │   │ [✎]                  │   │ compartas. Puedes    │
│  costos.           │   │ Si te cuesta $100 y  │   │ cambiarlo después.   │
│                    │   │ ganas 100%, cobras   │   │                      │
│                    │   │ $200. Tu ganancia    │   │                      │
│                    │   │ también paga tu      │   │                      │
│                    │   │ trabajo.             │   │                      │
│  ● ○ ○             │   │  ○ ● ○               │   │  ○ ○ ●               │
│  [Siguiente]       │   │ [Atrás] [Siguiente]  │   │ [Atrás] [Empezar]    │
│  Omitir            │   │ Omitir               │   │ Omitir               │
└────────────────────┘   └──────────────────────┘   └──────────────────────┘
```
Datos: `api.getSettings()` · `api.updateSettings()`. "Omitir" usa los valores por defecto.

#### V2. Home — Recetas
```
┌──────────────────────────────┐
│ Mis recetas       [🛒] [⚙️]  │  ← 🛒 Plan de compras (v1.x, VIP, D52)
│ ┌──────────────────────────┐ │
│ │ [foto] Pastel de choc.   │ │  ← foto en miniatura (v1.x)
│ │ 12 piezas        [⋮]     │ │  ← menú: Duplicar, Compartir (v1.x), Eliminar
│ │ Costo $223 → Precio $560 │ │
│ │ ⚠ Precio de insumo cambió│ │  ← solo si aplica
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ [foto] Galletas de avena │ │
│ │ 24 piezas        [⋮]     │ │
│ │ Costo $120 → $210        │ │
│ │ ⚠ Falta precio: Avena    │ │  ← si hay ingredientes sin precio
│ └──────────────────────────┘ │
│  (lista infinita, cursor)    │
│                        [＋]  │
├──────────────────────────────┤
│   Recetas     Ingredientes   │
└──────────────────────────────┘
```
Textos y acciones: buscador ("Buscar receta"), botón "＋ Nueva receta" bajo el buscador (estilo Tienda), sin filtro de borradores (D40), swipe → Duplicar / Eliminar, confirmación de eliminar ("¿Eliminar «Pastel de chocolate»? Esta acción no se puede deshacer. [Cancelar] [Eliminar]", con *undo* breve). **Estado vacío:** ilustración + "Aún no tienes recetas" + botón "Crear mi primera receta".

#### V3. Nueva / Editar receta (stepper de 3 pasos)
> **Implementado distinto al boceto:** Paso 1 = nombre + switch "Vender por piezas" (D38); Paso 2 = botones "Crear ingrediente" / "Agregar ingrediente" arriba, costo en vivo por línea y total; Paso 3 = Empaque ($, × piezas, D39) + Gastos fijos ($, D23) + Notas; botón final "Guardar y ver precio" (sin borradores, D40). Editar receta reutiliza el mismo formulario (`RecipeWizard`).
```
Paso 1: Datos              Paso 2: Ingredientes          Paso 3: Empaque y gastos
┌──────────────────────┐   ┌──────────────────────────┐   ┌───────────────────────┐
│ ← Nueva receta   1/3 │   │ ← Ingredientes       2/3 │   │ ← Empaque y gastos 3/3│
│ Foto (opcional) v1.x │   │ Harina    250 g    $5.50 │   │ Empaque               │
│ [ ＋ Agregar foto ]  │   │ Huevo     4 pza   $12.00 │   │ [ Caja pastel  $25 ]  │
│ Nombre               │   │   ≈16 pzas por kg (est.) │   │ [＋ Agregar empaque]  │
│ [Pastel chocolate  ] │   │ Azúcar    200 g  ⚠ falta │   │ Gastos fijos          │
│ ¿Cuántas piezas o    │   │          precio          │   │ (luz, gas…)           │
│ porciones rinde?     │   │ [＋ Agregar ingrediente] │   │ [% del costo✓][Monto] │
│ [−]   1  [＋]        │   │                          │   │ [ 10 % ] = $18.00     │
│                      │   │ Costo ingredientes       │   │ (de Ajustes; cámbialo │
│                      │   │ $180.00 (en vivo)        │   │  solo para esta receta│
│                      │   │ ⚠ Costo incompleto: falta│   │ Notas                 │
│                      │   │ el precio de Azúcar      │   │ [                   ] │
│ [Siguiente]          │   │ [Atrás]   [Siguiente]    │   │ [Ver resultado →]     │
│ Cancelar             │   │                          │   │ [Guardar borrador]    │
└──────────────────────┘   └──────────────────────────┘   └───────────────────────┘
```
- **Gastos fijos (paso 3):** por defecto se usa lo de Ajustes (ej. 10% del costo de ingredientes). El usuario puede cambiar solo para esta receta entre **% del costo** y **monto fijo** (ej. "$20 por este pastel"). El monto calculado ($18.00) lo devuelve BACK.
- **"＋ Agregar empaque"** abre el mismo selector (V4); lo que se crea desde aquí queda marcado como empaque automáticamente.
- El costo de cada línea y el subtotal **vienen de `api.previewRecipe`** (debounce); la UI solo pinta.
- **Foto (v1.x):** "＋ Agregar foto" abre una hoja con **Tomar foto · Elegir de la galería · Quitar foto · Cancelar**; texto de ayuda "Se guarda reducida para ahorrar espacio". "Elegir de la galería" usa el *photo picker* del sistema (no pide permiso); solo "Tomar foto" pide permiso: "Necesitamos acceso a tu cámara para tomar la foto del producto".
- Arriba de la lista, dos botones: **"Crear ingrediente"** (abre "Nuevo ingrediente", V4) y **"Agregar ingrediente"** (abre la lista de mis ingredientes, V4). Lo creado se guarda en la BD en ese momento (D22, §5.1).
- Cada línea tiene el switch **"Cobrar el paquete completo"** (D29).
- Selector de unidad por línea con **solo las unidades permitidas** para ese ingrediente (D28), conversión resuelta en BACK. Con taza/cda/cdita la línea muestra "Se considera 1 taza = 240 ml". Si el ingrediente se compra por kilo y se usa por pieza, la línea muestra la estimación usada ("≈16 pzas por kg"). Swipe en una línea → Eliminar.
- Validación inline (nombre obligatorio, piezas ≥ 1, cantidades > 0); guardado automático como borrador al salir (`saveRecipe` con `estado: "borrador"`; "Ver resultado" la guarda como `activa`); al cancelar con cambios: "¿Descartar cambios? [Seguir editando] [Descartar]".

#### V4. Selector de ingrediente (modal que sube desde abajo)
Dos modos, uno por cada botón del Paso 2:
```
"Agregar ingrediente"                "Crear ingrediente" → Nuevo ingrediente
┌──────────────────────────────┐    ┌──────────────────────────────────┐
│ Agregar ingrediente          │    │ Nuevo ingrediente                │
│ [🔍 Buscar ingrediente     ] │    │ Sugeridos                        │
│ Harina de trigo   $0.022/g   │    │ (Limón)(Avena)(Canela)…  → desliza│
│ 1 kg                         │    │ Nombre                           │
│ Huevo             $3.00/pza  │    │ [ lim                          ] │
│ Azúcar          ⚠ sin precio │    │ Autocompletar: (Limón)           │
│ ...                          │    │ Contenido del paquete            │
│ Cancelar                     │    │ [ 1 ] (g)(kg)(ml)(L)(pza)        │
└──────────────────────────────┘    │ ≈12 piezas por kilo (estimado)   │
                                    │ Precio del paquete [ $ 30.00 ]   │
                                    │ [ Guardar y usar ]               │
                                    │ Cancelar                         │
                                    └──────────────────────────────────┘
```
- Solo se piden **nombre, presentación y precio** (D22, §5.1). No hay merma (D30) ni densidad (D28).
- **Sugeridos** (semilla, sin precio): fila horizontal arriba del formulario; solo los que aún no están en "Mis ingredientes". Tocar uno llena nombre, unidad de compra y piezas por kilo.
- **Autocompletar:** al escribir parte del nombre aparecen chips con los sugeridos que coinciden; si se escribe el **nombre completo** de un sugerido ("limon", "HUEVO"), sus datos se aplican solos.
- **No se puede crear un ingrediente que ya existe** (nombre igual al normalizar: sin acentos ni mayúsculas, conservando la ñ): aparece "Ya tienes «Huevo» en tus ingredientes [Usar ese]". Con un nombre **parecido** (similitud ≥ 80%, ej. "Harina de trgo") se pregunta "¿Es el mismo ingrediente? [Sí, usar ese] [No, es otro]". BACK rechaza el duplicado aunque la UI no avise (regla en `src/core/nombres.ts`).
- Las piezas por kilo de un sugerido solo se usan si se compra por peso; comprado por pieza, el costo por pieza es exacto.
- *"Ahora no" (crear sin precio, D22) se retiró de la pantalla; pendiente confirmar si el precio pasa a ser obligatorio.*
Datos: `api.listIngredients` · `api.listSuggestedIngredients` · `api.saveIngredient`.

#### V5. Resultado (la pantalla "estrella")
> **Implementado distinto al boceto:** sin selector "Vender: Entero | Piezas" (se eligió en el Paso 1, D38); empaque en el desglose como "Empaque (12 × $3.00)"; línea "Compra inicial" bajo el desglose (D41); "Guardar cambios" regresa a Home con toast; "Editar receta" abre V3 en modo edición.
Modo **Entero**:
```
┌──────────────────────────────┐
│ ←  Pastel de chocolate  [⋮]  │  ← menú: Editar receta, Duplicar, Eliminar
│ [ foto del producto ]  v1.x  │
│ ⚠ Falta el precio de: Azúcar │  ← solo si falta alguno
│   [Completar precios]        │
│                              │
│ Vender:  [Entero ✓] [Piezas] │
│                              │
│   Precio sugerido            │
│       $ 560                  │  ← grande, protagonista
│   Redondeado hacia arriba    │
│                              │
│ Ganancia sobre tu costo      │
│ [50] [100] [150✓] [200][Otro]│  ← "Otro" abre un campo (ej. 120%)
│ Redondear precio     [ ──◯ ] │
│                              │
│ ┌ Desglose ────────────────┐ │
│ │ Ingredientes      $180   │ │
│ │ Gastos fijos (10%) $18   │ │
│ │ Empaque            $25   │ │
│ │ ─────────────────────    │ │
│ │ Costo total       $223   │ │
│ │ Tu ganancia  +$337       │ │  ← verde
│ │ (151.1% sobre tu costo)  │ │  ← ganancia REAL tras redondear
│ └──────────────────────────┘ │
│ [Ver ingredientes ▾]         │
│ Compra inicial  $208         │  ← gratis (D41)
│ [Compartir] v1.x             │
│ [Editar receta]              │
└──────────────────────────────┘
```
Modo **Por piezas**:
```
│ Vender:  [Entero] [Piezas ✓] │
│ Piezas (de la receta)        │
│        [−]   12   [＋]       │
│                              │
│   Precio sugerido por pieza  │
│       $ 47                   │
│   12 piezas = $564 en total  │
│   Tu ganancia: +$341         │
│   (152.9% sobre tu costo)    │
```
- El número de piezas es el mismo dato de la receta (D25); si se cambia aquí y se guarda, se actualiza la receta.
- La ganancia es **la misma en ambos modos** (D35): cambiar de Entero a Piezas no la mueve. Se elige con chips + "Otro", sin slider (D36).
- Cambiar **Entero/Piezas, número de piezas, chips de ganancia o el switch de redondeo** llama a `api.previewPricing`; la pantalla solo repinta.
- **Redondear precio** (switch, D32): activado sube el precio por tramos ($1 / $5 / $10); desactivado muestra el precio exacto. Sin otros modos.
- Botón **"Guardar esta configuración"** (aparece si hubo cambios) → `api.saveSaleOptions`. Texto de ayuda en "Redondeado hacia arriba": "El precio se sube al siguiente múltiplo para no perder ganancia".
- Donut o barra apilada opcional "en qué se va el costo".
- **Compartir** *(v1.x)* → V11. **Duplicar** *(v1.x)* → copia y abre "Editar receta" (§5.1). El Plan de compras no se abre desde aquí: va en el encabezado de Recetas (D52).

#### V6. Ingredientes (catálogo)
```
┌──────────────────────────────┐
│ Ingredientes           [🔍]  │
│ [Todos] [Sin precio]         │
│ ┌──────────────────────────┐ │
│ │ Harina de trigo          │ │
│ │ 1 kg · $22.00 · $0.022/g │ │
│ │ Usado en 5 recetas       │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ Azúcar            ⚠      │ │
│ │ Sin precio · usado en 2  │ │
│ └──────────────────────────┘ │
│                        [＋]  │
└──────────────────────────────┘
```
Lista con buscador y filtro "Sin precio" (sin categorías en v1, D37). FAB "＋ Nuevo ingrediente". **Estado vacío:** "Aún no tienes ingredientes. Agrégalos al crear una receta o pulsa ＋".

#### V7. Detalle de ingrediente
```
┌──────────────────────────────┐
│ ← Harina de trigo   [Editar] │
│ Presentación: 1 kg   $22.00  │
│ Costo por gramo: $0.022      │
│ (huevo: "≈16 piezas por kilo │
│  · $3.00 por pieza (estim.)" │
│  [Ajustar])                  │
│ ── Usado en ──               │
│  Pastel de choc. · Galletas  │
│ [Actualizar precio]          │
│ [Eliminar ingrediente]       │
└──────────────────────────────┘
```
- **Actualizar precio** abre un formulario (nuevo precio, presentación) y, al guardar, el BACK devuelve el impacto: "Esto cambiará el costo de 7 recetas (+$3.20 en promedio). [Cancelar] [Guardar]".
- **Eliminar:** si está en uso, "Este ingrediente se usa en 5 recetas. No se puede eliminar hasta quitarlo de ellas".

#### V8. Gastos fijos — *reemplazada: ahora es un campo $ dentro de Ajustes (D23)*
```
┌──────────────────────────────┐
│ ← Gastos fijos               │
│ Luz, gas y otros gastos que  │
│ se suman al costo de cada    │
│ producto.                    │
│                              │
│ ¿Cómo quieres calcularlos?   │
│ (•) % del costo de           │
│     ingredientes  [ 10 % ]   │
│ ( ) Monto fijo por receta    │
│                   [ $ 20 ]   │
│                              │
│ Ejemplo: si tus ingredientes │
│ cuestan $180, se suman $18.  │  ← lo devuelve el BACK
│                              │
│ Puedes cambiarlo en cada     │
│ receta.                      │
│ [Guardar]                    │
└──────────────────────────────┘
```
Ya no hay lista de gastos mensuales, horas productivas ni tarifa por hora.

#### V9. Ajustes
```
┌──────────────────────────────┐
│ Ajustes                      │
│ MI NEGOCIO                   │
│  Nombre del negocio    [ › ] │
│  Contacto (opcional)   [ › ] │
│ CÁLCULO                      │
│  Ganancia por defecto 100% › │
│  Gastos fijos      10%   ›   │  ← abre V8
│  Redondear precio   [ ──◯ ]  │  ← switch (D32)
│ MIS DATOS                    │
│  Exportar respaldo       ›   │
│  Importar respaldo       ›   │
│ ACERCA DE                    │
│  Versión · Aviso de privacidad│
└──────────────────────────────┘
```
- Sin IVA/comisión (D31), moneda e idioma (siempre MXN y español), piezas por defecto (D33) ni selector de tema (D34).
- **Exportar respaldo:** texto "Se guardará una copia de todos tus datos en un archivo. Guárdalo en un lugar seguro (por ejemplo, tu Drive o WhatsApp)." → botón "Exportar" → selector de compartir del sistema. Confirmación: "Respaldo listo".
- **Importar respaldo:** "Elige un archivo de respaldo. **Esto reemplazará todos tus datos actuales.** Antes de continuar se guardará una copia de lo que tienes ahora. [Cancelar] [Elegir archivo]". Mensajes de error: "Este archivo no es un respaldo válido." · "Este respaldo es de una versión más nueva de la app. Actualiza la app para importarlo." · éxito: "Datos importados correctamente".
- En v2: cuenta, plan, cerrar sesión, eliminar cuenta y datos.

#### V10 (v2). Plan VIP / Cuenta
- **Paywall:** beneficios de la nube (respaldo, multidispositivo, extras), precio, prueba gratis si aplica, "Restaurar compras", "Términos" y "Privacidad".
- **Activación:** "Continuar con Google" → importar datos locales.
- **Cuenta:** estado de sincronización ("Sincronizado hace 2 min" / "3 cambios pendientes"), plan activo y vencimiento, cerrar sesión, **eliminar cuenta y datos**.

#### V11 (v1.x). Compartir
```
┌──────────────────────────────┐
│ ←  Compartir                 │
│ ┌──────────────────────────┐ │
│ │   [  foto del producto ] │ │  ← vista previa de la imagen
│ │   Pastel de chocolate    │ │     que se enviará
│ │   $560 · entero          │ │
│ │   Pastelería Luna        │ │
│ │   Pedidos: (contacto)    │ │
│ └──────────────────────────┘ │
│ Qué incluir                  │
│ [✓] Foto del producto        │
│ [✓] Precio                   │
│ [ ] Precio por pieza (12)    │
│ [✓] Nombre y contacto del    │
│     negocio                  │
│ [ ] Desglose de costos       │
│     Solo para ti: no lo      │
│     compartas con tu cliente │
│ Mensaje (opcional)           │
│ [ Pedidos con 2 días de      │
│   anticipación            ]  │
│ [Compartir]  [Guardar imagen]│
│ [Copiar texto]               │
└──────────────────────────────┘
```
- Si la receta **no tiene foto**, la ficha se genera sin imagen y se ofrece "＋ Agregar foto" para mejorarla.
- **Compartir** abre el selector del sistema (WhatsApp, redes…); **Guardar imagen** la guarda en la galería (pide permiso solo de escritura); **Copiar texto** copia un texto simple con nombre y precio.
- Con "Desglose de costos" activado aparece el aviso: "Esta imagen muestra tus costos y ganancia".
- Los textos y cifras los entrega `api.getShareCard`; la UI solo los pinta.
- En v2 gratis puede llevar una marca de agua discreta (por definir).

#### V12 (v1.x, VIP). Plan de compras
Se abre con el ícono 🛒 del encabezado de Recetas (D52). Plan completo en §5.1.
```
┌──────────────────────────────┐
│ ←  Lista del súper           │
│ ┌ ¿Qué vas a preparar? ────┐ │
│ │ Pastel de chocolate   ✕  │ │
│ │ ¿Cuántos? [−]  2  [＋]   │ │
│ │ ──────────────────────── │ │
│ │ Galletas de avena     ✕  │ │
│ │ ¿Cuántos? [−]  1  [＋]   │ │
│ │ [＋ Agregar receta]      │ │
│ └──────────────────────────┘ │
│ ┌ Qué comprar ─────────────┐ │
│ │ Harina              $22  │ │
│ │ Comprar 1 paquete de 1 kg│ │
│ │ Necesitas 700 g ·        │ │
│ │   Sobran 300 g           │ │
│ │ ──────────────────────── │ │
│ │ Mantequilla         $90  │ │
│ │ Comprar 2 paquetes de    │ │
│ │   225 g                  │ │
│ │ Necesitas 450 g ·        │ │
│ │   No sobra               │ │
│ │ ...                      │ │
│ └──────────────────────────┘ │
│ Total de compra     $208     │
│ [Compartir lista]            │
└──────────────────────────────┘
```
- Un ingrediente sin precio muestra "—" y el total dice "incompleto".
- "＋ Agregar receta" abre el buscador de recetas; las ya elegidas salen como "Ya agregada".
- Sin recetas: "Elige las recetas que vas a hacer".
- "Compartir lista" la manda como texto para llevarla al súper.
- Datos: `api.getPurchasePlan`; cada cambio de recetas o de veces lo vuelve a pedir.

#### Estados transversales
Vacío, cargando (skeleton), error con "Reintentar", sin conexión (solo v2), confirmaciones destructivas con *undo*, permisos denegados ("Activa el permiso en Ajustes del teléfono").

---

## 15. Roadmap y estimación

> Las horas del plan original (40–60 h) cubrían solo el formulario + cálculo simple. Con gastos fijos, conversiones, unidad de venta, respaldo y arquitectura preparada para nube, la estimación realista sube (quitar la mano de obra y la pantalla de gastos mensuales la bajó un poco). Son estimaciones iniciales. No hay validación con usuarias ni analítica en v1: las pruebas las hace el desarrollador (D16).

### v1 — MVP local (~96–129 h)
| Fase | Contenido | Horas |
|---|---|---|
| **F0 — Decisiones y diseño** | Cerrar preguntas abiertas, golden cases de cálculo, wireframes de V2–V5 | 6–10 |
| **F1 — Base técnica + `core`** | Fijar SDK (§9.1), entorno de dev build en Windows (Android Studio + JDK 17, `npx expo run:android`), proyecto Expo, TypeScript, lint/CI (`expo-doctor`, `expo install --check`), `contract`, motor de cálculo (markup, gastos fijos % / monto, redondeo por tramos, unidad de venta, validaciones), conversión de unidades (incluido kg↔pieza), **tests golden** | 18–24 |
| **F2 — Persistencia + adaptador Local** ✅ (2026-10-15) | Esquema Drizzle, migraciones, repositorios SQLite (expo-sqlite), adaptador local (`createLocalApi`) que cumple el contrato, datos de ejemplo de desarrollo, pruebas sobre SQLite real | 14–18 |
| **F3 — Design system + navegación** | Tokens, componentes base, tabs, estados vacío/carga/error (solo tema claro, D34) | 10–14 |
| **F4 — Recetas y Resultado** | V2, V3, V4, V5 con preview en vivo, creación de ingredientes desde la receta, entero/piezas, simulador de ganancia, "falta precio" | 26–32 |
| **F5 — Ingredientes, ajustes, respaldo** | V6, V7, V8 (gastos fijos simples), V9 + recálculo e impacto de precios + ingredientes sugeridos + exportar/importar `.db` | 14–19 |
| **F6 — Pulido y build** | QA propio, rendimiento, accesibilidad, pruebas de migración, build de producción (**release** con R8, `targetSdkVersion` ≥ 36) | 8–12 |

**Orden de desarrollo:**
1. `core` con cálculo + tests → 2. Persistencia SQLite + adaptador Local → 3. Formulario de receta con costo en vivo → 4. Resultado con unidad de venta y precio sugerido → 5. Ingredientes y ajustes (incluye gastos fijos) → 6. Respaldo → 7. Pulido.

### v1.x — Funciones sueltas (estimaciones; sin orden fijo)
| Función | Horas |
|---|---|
| Foto del producto + Compartir (V11, tabla `recipe_images`) | 10–14 |
| Duplicar receta | ~2 |
| Plan de compras con una o varias recetas (V12, D52) | 8–10 |
| Usar tu propio precio (D54) | 4–5 |
| Recordatorio de respaldo (D56) | 2–3 |
| Actualizar precios rápido (D55) | 4–6 |
| *Fuera por ahora (D53):* categorías y favoritos 5–10 · sub-recetas 12–18 (§20) | — |

### v2 — Nube y VIP (~76–106 h, mucho después)
| Fase | Contenido | Horas |
|---|---|---|
| **F7 — Backend base** | Extraer paquetes `core`/`contract`, Fastify, Postgres, Drizzle, repositorios Postgres, despliegue, CI/CD | 25–35 |
| **F8 — Auth y cuentas** | Inicio de sesión con Google, JWT/refresh, `/me`, eliminar cuenta, límites por plan | 8–12 |
| **F9 — `HttpApiAdapter` + sync** | Adaptador HTTP, outbox, push/pull, conflictos, importación de datos locales | 25–35 |
| **F10 — Suscripción VIP** | Producto en Google Play, RevenueCat + webhook, paywall, restaurar compras, límites en BACK | 10–14 |
| **F11 — Observabilidad y endurecimiento** | Rate limiting, backups, monitoreo, pruebas de carga ligeras | 8–10 |

---

## 16. Investigaciones necesarias

**Para la v1**
- [ ] Probar apps competidoras (**wokito**, **BakeData**, Recetas&Costos): flujos, qué les falta, reseñas negativas.
- [ ] **Qué ingredientes incluir como sugeridos** (semilla, sin precios): unidad de compra y de uso habituales, y piezas por kilo de lo que se usa por pieza (huevo, limón, plátano…); fuente confiable de esos datos. Qué unidades y presentaciones se usan en México (kilo, litro, bulto, "taza", "cucharada", caja de huevo…).
- [ ] Mejores prácticas de costeo en gastronomía: rendimiento, **% típico de gastos fijos** sobre ingredientes (validar el 10% por defecto) y **ganancia típica** sin mano de obra (validar 100% por defecto y los chips 50/100/150/200).
- [ ] **Piezas por kilo aproximadas** para la semilla (huevo ≈ 16 según tamaño; limón, plátano, jitomate, etc.) y fuente de esos datos.
- [ ] Hábitos de precio: redondeo, cobro por pieza o por pedido.
- [ ] Prueba de concepto de **expo-sqlite + Drizzle** en un dev build con el **SDK fijado en §9.1** (57, o 58 si ya es estable): migraciones empaquetadas (Metro/Babel), rendimiento, build **release** (R8), **soporte de BLOB** para las fotos (N2), API de respaldo/serialización de `expo-sqlite` (§12.2) y migraciones probadas en Vitest con `better-sqlite3` (§6.5).
- [ ] Verificar compatibilidad con New Architecture de cada librería nativa (FlashList v2, MMKV, `react-native-view-shot`) en el SDK elegido.
- [ ] ¿Reutilizar la capa de datos de Tienda (`persistir`, `cambios.js`, `ids.js`, migraciones, respaldo `.db`) o empezar de cero? (P16)
- [ ] Respaldo `.db`: manejo del modo WAL (checkpoint), cierre de conexión al reemplazar y ruta del archivo en Expo.
- [ ] `decimal.js` vs `big.js` en Hermes (tamaño de bundle y rendimiento).
- [ ] Política de seguridad de dependencias (lockfile, `npm ci`, revisión de avisos) a raíz del ataque a TanStack de mayo de 2026.
- [ ] Para v1.x: captura de la ficha a imagen (`react-native-view-shot`), compartir imagen a WhatsApp y guardado en galería; permisos de cámara/galería conforme a la política de Google Play de fotos y videos (*photo picker*, sin `READ_MEDIA_IMAGES`).

**Pendientes post-v1 (se verán después de terminar v1)**
- [ ] **Pagos:** métodos de pago admitidos por Google Play para suscripciones en México, precio en MXN, plan anual/mensual, prueba gratis.
- [ ] **Fiscal:** obligaciones por recibir ingresos de Google Play (régimen, facturación); consultar a un contador. Punto de equilibrio (comisión de Google + hosting).
- [ ] **Publicación y soporte:** política de privacidad (URL), formulario de seguridad de datos, **prueba cerrada obligatoria para cuentas personales nuevas** de Google Play (a la fecha, 12 testers durante 14 días; verificar la vigente), requisito de **target API 36** (desde el 31-ago-2026; el siguiente año será API 37), nombre y marca, palabras clave de tienda, canal de soporte.
- [ ] **Suscripción:** RevenueCat (precios y límites del plan gratuito, integración con Expo dev build, webhook), Google Play Billing (periodos de gracia, cuenta en espera, reembolsos).
- [ ] **Sync y backend:** outbox propio vs PowerSync vs ElectricSQL vs WatermelonDB; auth con Google Sign-In (Better Auth/Lucia vs Supabase Auth vs Firebase Auth); costos de hosting (Fly.io / Railway / Render / Neon).
- [ ] **Privacidad y tiendas:** eliminación de cuenta, LFPDPPP en México.
- [ ] **Analítica** (por ahora no) y validación con usuarias (las pruebas las hace el desarrollador).

---

## 17. Preguntas abiertas y notas para agentes

### Ya resueltas
| # | Pregunta | Resolución |
|---|---|---|
| P1 | Margen vs markup | **Markup** (D1) |
| P5 | ¿Offline obligatorio en v2? | **Sí, offline-first** (D8) |
| P10 | Monetización | **Freemium con suscripción VIP por Google Play** (D7) |
| — | Stack de datos en Expo | **expo-sqlite + Drizzle** (D3) |
| — | ¿Cálculos sencillos en la UI? | Solo de presentación; dinero en BACK (D2) |
| — | Redondeo | Hacia arriba, por tramos, sobre el precio de venta (D13) |
| — | Respaldo | Exportar/importar `.db` (D11) |
| — | Ingredientes semilla | Sin precio (D14) |
| — | Monorepo en v1 | No; un solo proyecto Expo (D15) |
| — | Pruebas y analítica | Pruebas propias, sin analítica (D16) |
| — | Dinero en BD | Entero en centavos (D20) |
| — | Versión de Expo / Expo Go | SDK fijado + dev build; política en §9.1 (D21) |
| — | Orden de operaciones del precio | Costo → markup → redondeo (§6.1; sin IVA ni comisión, D31) |
| — | Versión del esquema | `PRAGMA user_version` (§12.1) |
| P4 | Mano de obra y gastos fijos en el MVP | **Sin mano de obra** (D24); gastos fijos simples: % del costo o monto fijo (D23) |
| — | Creación de ingredientes | Desde la receta, guardados al momento, solo nombre + presentación + precio (D22) |
| — | Porciones vs piezas | Un solo dato: piezas o porciones que rinde (D25) |
| — | Huevo y similares (kilo → pieza) | La app estima las piezas por kilo (D26) |
| P19 | ¿Precio obligatorio al crear un ingrediente? | **Sí**, al crear y al editar; BACK lo valida (D22, 2026-10-21) |

### Abiertas
**Producto**
- **P2 — Público objetivo:** ¿solo repostería/comida o cualquier producto casero (manualidades, velas, jabones)? Cambia el lenguaje ("receta" vs "producto") y las unidades.
- **P3 — Nombre de la app:** afecta dominio, bundle ID y tienda. ¿Se define antes de crear el repositorio?
- **P13 — Límites del plan gratis (v2):** ¿cuántas recetas/ingredientes? ¿Compartir con marca de agua?
- **P17 — Variantes de receta:** ver nota N1.

**Técnicas**
- **P6 — Auth (v2):** ¿servidor propio con inicio de sesión con Google, o un servicio de identidad (Supabase Auth/Firebase) solo para login?
- **P7 — ¿Habrá versión web** (panel o calculadora pública)?
- **P8 — ¿Multiusuario/equipos?** cambia el modelo de permisos en v2.
- **P9 — Plataformas:** ¿Android primero (Google Play) e iOS después, o ambas?
- **P14 — Suscripción vencida (v2):** ¿la nube queda en solo lectura, con periodo de gracia (¿30 días?) o se borra? *(Recomendación: solo lectura + exportar, nunca borrar de golpe.)*
- **P16 — ¿Reutilizar la capa de datos de Tienda** o empezar de cero con expo-sqlite + Drizzle?
- **P18 — Imagen del producto:** confirmar guardado en SQLite (BLOB) frente a archivos sueltos (ver N2).

**Negocio**
- **P11 — Integración con el catálogo (idea 02) y Tienda:** ¿se comparte cuenta/backend desde ahora?
- **P12 — Moneda y país:** ¿solo MXN al inicio o multi-moneda en el diseño de datos? *(Recomendación: guardar `currency` en cada monto.)*
- **P15 — Precio y formato de la suscripción** (v2).

### Notas para agentes
- **N1 — Variantes de receta:** ver el cuadro "📌 NOTA PARA AGENTES" en §5. Un agente que lea este plan debe **evaluar si agregar variantes es buena idea** antes de cerrar el modelo de recetas, respondiendo las 4 preguntas del cuadro.
- **N2 — Imagen del producto y respaldo `.db`:** ver el cuadro en §12.1. Validar en la prueba de concepto.

---

## 18. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Errores de cálculo (dinero real del usuario) | Alto | Decimal, golden tests por tramo de redondeo y modo de venta, ejemplos reales revisados por el desarrollador |
| Duplicar lógica de dinero en la UI "por rapidez" | Alto | Regla ESLint `no-restricted-imports`, revisión de PRs, adaptadores únicos |
| Pérdida de datos del usuario gratis (desinstalar) | Medio-alto | Respaldo `.db` en v1, aviso visible en Ajustes; nube en v2 |
| Importar un `.db` incompatible o corrupto | Medio | Validar versión de esquema, copia automática antes de reemplazar, pruebas de migración |
| Respaldo `.db` pesado con fotos | Medio | Reducir y comprimir imágenes, miniaturas aparte (N2) |
| Costos incompletos por ingredientes sin precio | Medio | `completo: false` + avisos "falta precio" en Receta/Resultado/Home |
| Complejidad del sync en v2 | Medio-alto | Outbox simple, LWW, IDs de cliente y columnas de sync desde v1 |
| Estados de suscripción (gracia, cuenta en espera, reembolso, restauración) | Medio | RevenueCat + webhook; backend como único que decide el acceso a la nube |
| Dependencias comprometidas (cadena de suministro npm) | Medio | Lockfile, `npm ci`, versiones fijas, revisar avisos de seguridad |
| Incompatibilidad de SDK (Expo Go, librerías, actualizaciones) | Medio | Dev build en lugar de Expo Go, SDK fijado, `npx expo install`, `expo-doctor` en CI, actualizar un SDK a la vez (§9.1) |
| Rechazo en Google Play (target API, permisos de fotos) | Medio | `targetSdkVersion` ≥ 36, *photo picker*, media library solo escritura |
| Alcance creciente (variantes, sub-recetas, VIP extras…) | Medio | Fases cerradas; v1 publicable antes de v1.x y v2; decidir variantes con la nota N1 |
| Mercado con competidores con IA | Medio | Diferenciar con MX, simplicidad, recálculo automático y plan de compras |
| Datos de densidades inexactos | Medio | Permitir densidad personalizada por ingrediente; mostrar la conversión usada |
| Precio sugerido bajo al no haber mano de obra | Medio | Ganancia por defecto 100% y chips altos (D24); explicar en onboarding que la ganancia paga el trabajo |
| Estimación de piezas por kilo inexacta (huevo chico vs grande) | Bajo | Mostrar "≈16 pzas por kg (estimado)" en la línea y permitir ajustarlo en el detalle |

---

## 19. Viabilidad de mercado

**Nivel: MEDIA-ALTA — Competencia joven, espacio para diferenciarse.**

Competencia directa:
- **wokito** (Argentina) — costos de recetas + IA + pedidos + clientes (con planilla)
- **BakeData** (Argentina) — tortas con mano de obra + gastos fijos + pedidos en la nube
- **Recetas&Costos, Recetas&CostosPlus, Costeo y Precio de Recetas, KitchenCost, Calcular Costos Recetas** — apps simples de iOS/Android

El dolor es real (no saber cuánto cobrar) pero la mayoría cobra suscripción o está orientada al sur del continente. Poca oferta enfocada a México/hispanos.

### Sugerencias para triunfar

1. **Incluir gastos fijos (luz, gas) de forma sencilla** (% o monto fijo) y una ganancia por defecto que pague el trabajo — es lo que el público olvida, sin la complejidad de wokito/BakeData.
2. **Recálculo automático:** si sube el precio de la harina, todas las recetas se ajustan solas.
3. **Conversiones automáticas** (tazas → gramos, kg → ml) que tanto batalla el repostero.
4. **Entero o por piezas**, con precio por pieza listo para cotizar.
5. **En español de México** con unidades locales ($ MXN).
6. **Compartir con foto** (v1.x): la ficha con el precio es útil para cotizar por WhatsApp y puede servir de canal de adquisición.
7. **A futuro: integrarse con la idea 02** — crea receta → costo → precio → publícala en tu catálogo. Forma una suite.
8. **Plan gratis con límite de recetas y VIP con nube** (D7, D10): la calculadora básica siempre gratis; la nube y los extras se pagan.

### Prioridad

**#2 — Esfuerzo bajo-medio y dolor de usuario real.** Complemento natural del catálogo. *(El esfuerzo estimado se actualizó de ~40–60 h a ~96–129 h para v1 al incorporar los diferenciadores y la arquitectura preparada para nube; ya reflejado en el README.)*

---

## 20. Ideas para evaluar después

**Pospuestas para después de v1 (revisadas el 2026-10-06):** actualizar precios en bloque, aviso de precio mínimo, recordatorio para exportar el respaldo y comisión de apps de entrega como interruptor por receta.

### Posibles mejoras futuras
- **Sub-recetas** (D19, D53): usar una receta dentro de otra (betún, relleno, masa base). Lo difícil: evitar ciclos (A usa B y B usa A), decidir cuánto rinde la sub-receta (ej. "rinde 800 g"), pasar el costo y el aviso "precio cambió" a las recetas que la usan, y no dejar borrar una sub-receta en uso. Modelo: columna `subrecipe_id` NULL en `recipe_items`. ~12–18 h. Esperar a tener recetas reales que lo pidan.
- **Categorías y favoritos** (D37, D53): solo si las recetas pasan de unas 20 y el buscador ya no alcanza.

### Ideas sin decidir (no están en el alcance)
- Campo opcional de **precio de mercado** para comparar.
- **Descuentos y mayoreo** (precio por cantidad).
- **Recordatorio mensual** para actualizar precios de ingredientes (notificación local).
- Vista de **actualizar precios en bloque** (edición rápida de la lista de ingredientes).
- **Costo de gas/energía por horneado**.
- Exportar la ficha también como **PDF**.
- **Variantes de receta** (ver nota N1).
- **IVA y comisión de plataformas** (apps de entrega): `P = COSTO × (1 + ganancia%) / (1 − comisión)` y `P_final = P × (1 + IVA)`; orden costo → markup → comisión → IVA → redondeo. Validar el IVA con un contador. Descartado en v1 por D31.
- **Modo oscuro** (tokens con variantes oscuras; antes: fondo `#1E1A17`, tarjetas `#2A2521`). Descartado en v1 por D34.
- **Merma** (lo que se paga y no llega al producto: cáscaras, huesos). `costo_linea = cantidad / (1 − merma%)`; solo con peso/volumen, nunca con piezas (con "2 plátanos" la cáscara ya está en el precio por pieza). Posible modo "avanzado" o merma típica en los sugeridos (plátano ≈30%). Descartado en v1 por D30.
- **Tazas para ingredientes comprados por peso** (harina, azúcar): peso por taza por ingrediente desde la semilla (harina ≈120 g, azúcar ≈200 g, mantequilla ≈227 g; fuente: tabla de King Arthur Baking), 120 g por defecto y aviso "1 taza ≈ X g (estimado)". Descartado en v1 por D28.

---
