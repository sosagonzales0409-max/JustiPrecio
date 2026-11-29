# Decisiones de diseño

Reglas y decisiones que se citan en el código. Los comentarios usan estos IDs: `R3` es una regla de arquitectura, `D29` una decisión y `§6.1` una sección de este documento.

## Reglas de arquitectura (no se rompen)

| # | Regla | En la práctica |
|---|---|---|
| R1 | **v1 guarda en SQLite; una v2 podría guardar en la nube** | El contrato y el modelo de datos son los mismos. Pasar a la nube es agregar un adaptador, no reescribir pantallas |
| R2 | **Los datos se piden por pantalla**, nunca todo al iniciar | Cada pantalla tiene su función en `ApiClient` y su consulta de TanStack Query. No hay un store global con toda la base |
| R3 | **El dinero se calcula siempre en "BACK"**; la UI solo recibe datos y los pinta | Ver la tabla de abajo. ESLint (`no-restricted-imports`) prohíbe importar `@/core` desde `src/app`, `src/ui` y `src/features` |
| R4 | **Escalable desde el día 1** | IDs UUID generados en el cliente, migraciones versionadas y contrato validado con esquemas zod |

### R3 en detalle

La línea se traza por el tipo de número, no por qué tan simple es la operación.

| ✅ La UI sí puede (presentación) | ❌ La UI no puede (dinero que se muestra o se guarda) |
|---|---|
| Dar formato (`$1,250.00`, `250 g`) | Costo de una línea, subtotales y totales |
| Contar ("5 ingredientes") | Precio sugerido, precio por pieza, ganancia y porcentajes |
| Botones +/− | Conversión de unidades (taza → ml, kg → g) |
| Ordenar, filtrar, mostrar u ocultar | Redondeo comercial |
| Convertir el texto del teclado y validar campos vacíos | Recalcular al cambiar un precio; cantidades del plan de compras |

**Por qué:** lo "sencillo" deja de serlo (`cantidad × precio` pronto incluye paquetes completos, conversiones y redondeo), un centavo de diferencia entre lo que se ve y lo que se guarda quita confianza, y `0.1 + 0.2 !== 0.3`. En v1 no cuesta nada: el "BACK" corre en el mismo teléfono, detrás de `ApiClient`.

## Decisiones

| # | Decisión | Detalle |
|---|---|---|
| D1 | **Solo markup** | "Ganancia sobre el costo": costo $100 y ganancia 20 % → precio $120. Es como piensa quien vende productos caseros; no se ofrece "margen sobre el precio" |
| D11 | **Respaldo = el archivo `.db` de SQLite** | Exportar e importar la base completa (ver §12.2) |
| D20 | **Dinero en la base como entero en centavos** | La precisión decimal solo existe en memoria, dentro de `core` (ver §6.1) |
| D22 | **Los ingredientes se crean desde la receta** | Solo nombre, presentación (cantidad y unidad) y precio. Se guardan al agregarse, aunque la receta se descarte (ver §5.1) |
| D23 | **Gastos fijos: un monto en pesos por receta** | Luz, gas, agua… Valor por defecto en Ajustes, editable por receta |
| D26 | **Comprado por kilo, usado por pieza: la app estima** | Huevo: "1 kg = $48" y ≈ 16 piezas por kilo → ≈ $3.00 por pieza. El usuario no pesa nada |
| D28 | **Tazas y cucharadas solo para lo que se compra por volumen** | 1 taza = 240 ml, 1 cda = 15 ml, 1 cdita = 5 ml. Sin densidad: una taza de harina y una de azúcar pesan distinto y un valor único daría hasta 40 % de error. Regla en `src/core/unidades.ts` |
| D29 | **"Cobrar el paquete completo" por línea** | El costeo normal es proporcional. Para lo que sobra y se tira (una lata abierta), la línea cuesta los paquetes que se abren: ⌈cantidad / presentación⌉ × precio |
| D32 | **Redondeo por tramos fijos, solo se activa o desactiva** | Tramos de $1 / $5 / $10 (ver §6.3) |
| D36 | **Ganancia con chips + "Otro"** | 50 / 100 / 150 / 200 % y un campo libre; sin slider |
| D38 | **Entero o por piezas se elige al crear la receta** | Entero = 1 pieza; por piezas = 2 o más |
| D39 | **Empaque: un solo monto × piezas** | El empaque no es un ingrediente |
| D44 | **Repositorios sin interfaces** | `createRepos(db)` recibe la conexión: expo-sqlite en la app, `better-sqlite3` en memoria en las pruebas, con las mismas migraciones |
| D47 | **IDs UUID v4** con `randomUUID()` de `expo-crypto` | Se generan en el cliente, sin colisiones si algún día se sincroniza |
| D49 | **Teclado con `react-native-keyboard-controller`** | Con edge-to-edge, Android ya no encoge la pantalla al abrir el teclado |
| D52 | **Plan de compras (Lista del súper)** | Una o varias recetas y cuántas veces se hace cada una. Se suma cada ingrediente entre recetas **antes** de redondear a paquetes. No se guarda: se arma cada vez. Es Pro (ver §5.1) |
| D54 | **"Usar tu propio precio"** | El usuario captura el precio al que ya vende; la app muestra su ganancia real o "⚠ Pierdes $X". Se guarda en `recipes.precio_propio_centavos` (NULL = usa el sugerido) |
| D55 | **Actualizar precios rápido** (Pro) | Todos los ingredientes en una pantalla; se guardan en una transacción y se marca "precio cambió" en las recetas afectadas |
| D56 | **Recordatorio de respaldo** | Aviso solo si hubo cambios después del último respaldo y pasaron más de 30 días. "Ahora no" lo esconde 7 días |
| D58 | **Suscripción Pro local con RevenueCat** | Sin servidor ni cuenta. El estado Pro no se guarda en SQLite (ver §13) |
| D59 | **Gratis hasta 10 recetas, con candado suave** | Al llegar a 10 no se puede crear ni duplicar; las existentes siguen funcionando aunque venza la suscripción. La regla vive en BACK |
| D61 | **Qué es Pro** | Recetas ilimitadas, Lista del súper (D52), Actualizar precios rápido (D55) y las plantillas Vitrina y Etiqueta. La calculadora y lo demás son gratis |
| D68 | **Una sola migración inicial** | Desde la primera versión publicada, cada cambio de esquema es una migración nueva con su prueba |

## §5.1 Ingredientes y plan de compras

- Al agregar un ingrediente que no existe, se crea ahí mismo y se guarda (`api.saveIngredient`) para usarlo en otras recetas (D22). Si el nombre se parece a uno existente, la app pregunta si se quiere usar ese.
- **Plan de compras (D52):** por ingrediente, cuánto se necesita, cuántos paquetes comprar y cuánto sobra. Las cantidades se suman antes de redondear, también entre recetas: 300 g + 400 g de harina = 700 g → **1** paquete de 1 kg, no 2.
- El **precio del producto** se sigue costeando por consumo proporcional; el plan de compras responde otra pregunta: "cuánto dinero llevo al súper".

## §6 Modelo de cálculo

Todo vive una sola vez en `src/core`; la UI no repite estas fórmulas (R3).

### §6.1 Reglas numéricas y fórmulas

- Dinero con `big.js` (importado solo desde `@/core/decimal`), **nunca** con `number`.
- Las cantidades se llevan a la unidad base (g, ml, pza) antes de calcular. Entre tipos distintos solo se admite masa ↔ pieza con `piezas_por_kg` (D28).
- Se mantiene la precisión interna y se **redondea solo el resultado final** que se muestra.
- En la base, el dinero se guarda en centavos (D20) y los porcentajes y cantidades como texto decimal (`"12.5"`).
- Se costea con el último precio de compra. Si a un ingrediente le falta precio, se devuelve el costo parcial con `completo: false`.

```
costo_por_unidad_base = precio_compra / presentacion_en_base     (harina 1 kg a $22 → $0.022/g)
costo_linea           = cantidad_en_base × costo_por_unidad_base
costo_linea (D29)     = ⌈cantidad / presentacion⌉ × precio_compra
COSTO_TOTAL           = Σ costo_linea + gastos_fijos (D23) + empaque × piezas (D39)
precio                = COSTO_TOTAL × (1 + ganancia%)            (D1) → redondeo (§6.3)
```

### §6.3 Redondeo

Siempre hacia arriba, sobre el precio de lo que se vende (la pieza o el entero), nunca sobre el costo:

| Precio antes de redondear | Se redondea a |
|---|---|
| menos de $50 | $1 |
| de $50 a menos de $500 | $5 |
| $500 o más | $10 |

Los límites son semiabiertos: $50.00 cae en el tramo de $5 y $500.00 en el de $10. Un precio que ya es múltiplo del tramo no se mueve.

### §6.4 Ejemplo (pastel que rinde 12 piezas)

Ingredientes $180 + gastos fijos $18 + empaque $25 = **costo $223**. Ganancia 150 %:

- **Entero:** $223 × 2.5 = $557.50 → **$560** (tramo de $10).
- **Por piezas:** $223 / 12 × 2.5 = $46.46 → **$47 por pieza** (tramo de $1).

Es una prueba con respuesta conocida en `tests/core/precio.test.ts`.

### §6.5 Estrategia de pruebas

- **Pruebas con respuesta conocida** del motor: el ejemplo de arriba, cada tramo de redondeo y sus límites exactos ($49.99, $50.00, $499.99, $500.00), ingredientes sin precio, huevo comprado por kilo y usado por pieza, y "cobrar el paquete completo".
- **Base de datos y adaptador:** `expo-sqlite` no corre en Node, así que las pruebas usan `better-sqlite3` en memoria con las mismas migraciones de `drizzle/`.

## §7 Arquitectura

Arquitectura hexagonal ligera (puertos y adaptadores): las pantallas solo conocen la interfaz `ApiClient` (`src/api/client.ts`).

```
Pantalla (src/app)            api.saveRecipe(draft)  con TanStack Query
   ▼
ApiClient (src/api/client.ts)           el contrato (DTOs + zod en src/contract)
   ▼
createLocalApi (src/api/local)          valida, aplica reglas, calcula con core     (pesos)
   ▼
repos (src/db/repos)                    SQL con Drizzle, transacciones               (pesos ↔ centavos)
   ▼
SQLite (expo-sqlite)
```

Cada capa solo conoce a la de abajo: las pantallas no saben de SQL, los servicios no saben de centavos y los repositorios no saben de reglas. Si algún día hay servidor, se agrega un adaptador HTTP y las pantallas no cambian (R1).

## §12 Datos y respaldo

### §12.1 Modelo de datos

La fuente de verdad es `src/db/schema.ts`: IDs UUID en texto, fechas ISO en texto, dinero en centavos y cantidades decimales en texto. Los totales no se guardan: se calculan al leer, así que cambiar el precio de la harina recalcula todo sin migraciones. Las migraciones las genera `drizzle-kit` y nunca se editan una vez publicadas. La versión del esquema vive en `PRAGMA user_version`.

### §12.2 Respaldo

En `src/db/respaldo.ts`, fuera de `ApiClient`:

- **Exportar:** `VACUUM INTO` crea una copia compacta que incluye lo que sigue en el `-wal`; luego se comparte o se guarda en una carpeta.
- **Importar:** el archivo se lee como bytes y se abre **en memoria** con `deserializeDatabaseSync`. Se valida la cabecera, la versión (si es más vieja se migra en memoria; si es más nueva se rechaza), las tablas y `PRAGMA quick_check`. Después, en una sola transacción, se reemplazan los datos.
- **Por qué en memoria:** la primera versión usaba un archivo temporal + `ATTACH` y en el teléfono la copia se abría vacía (caché de conexiones por ruta de expo-sqlite o un `-wal` viejo). No hay que volver a ese método.
- Antes de reemplazar, la app guarda una copia automática de los datos actuales para poder volver.

### §12.3 Ingredientes sugeridos

`src/seed/sugeridos.ts` trae nombre, unidades y piezas por kilo aproximadas, **sin precio** (cada lugar tiene precios distintos). No se precargan en la base: aparecen como "Sugeridos" y se crean al usarlos por primera vez.

## §13 Suscripción Pro

- `react-native-purchases` y `react-native-purchases-ui` (RevenueCat) validan las compras con Google Play, manejan renovaciones y "restaurar compras", y recuerdan el último estado sin internet.
- **El estado Pro no se guarda en SQLite:** el respaldo `.db` se comparte completo y no debe regalar Pro. Lo da RevenueCat, ligado a la cuenta de Google.
- El estado vive fuera de React (`proStatusStore`) y las pantallas lo leen con `usePro()` / `useSyncExternalStore`. Las funciones Pro llevan un candado visible y abren el paywall al tocarlas.
- El límite del plan gratis se aplica en BACK: `createLocalApi(repos, { isPro })` lanza `RecipeLimitError` (D59).
