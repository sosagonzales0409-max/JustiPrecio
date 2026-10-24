# Estado del proyecto

> Qué está hecho y qué falta. El plan completo y las decisiones (D1–D61) están en [ROADMAP.md](ROADMAP.md).
> Leyenda: ✅ hecho · 🔲 pendiente · ❓ decisión pendiente · 📝 falta escribir su plan

**Última revisión:** 2026-10-24

| Versión | Estado |
|---|---|
| **v1** — app local, sin cuenta | En desarrollo: pantallas, motor, SQLite y respaldo listos. Faltan la suscripción VIP y el cierre |
| **v1.x** — mejoras sin servidor | Todo lo planeado está hecho (Foto + Compartir, Duplicar, Plan de compras, Tu precio, Recordatorio de respaldo, Actualizar precios); falta probarlo en el teléfono |
| **v2** — nube y suscripción | En duda: por ahora no se considera |

---

## v1 — Pendiente

### A. Suscripción VIP (D58–D61, antes del cierre)

Diseño en ROADMAP §13.0, §13.2, §13.4 y §13.5. Onboarding descartado (D57).

**Qué es VIP:** recetas ilimitadas (gratis hasta 10, candado suave), Lista del súper, Actualizar precios rápido y plantillas Vitrina y Etiqueta (Fiesta es gratis). $40 MXN/mes o $300/año, 7 días gratis en ambos. El estado VIP **no** va en SQLite (viaja en el respaldo).

#### A1. Lo que haces tú (fuera del código)
| | Tarea | Nota |
|---|---|---|
| ❓ | **Elegir el ID del paquete** | Hoy `com.anonymous.calculadoraprecios`. No se puede cambiar después de la primera subida a Play. Ej. `com.luissosa.calculadoraprecios`. El nombre comercial puede esperar |
| 🔲 | Cuenta de RevenueCat + proyecto | Nombres provisionales, se cambian después. Entitlement `vip`. **Agregar la app solo cuando esté el ID del paquete**; las credenciales de Google y los productos van después |
| 🔲 | Perfil de pagos (comerciante) en Play Console | Sin costo. Datos reales: el país (México) no se cambia. Cuenta bancaria en México. Revisar IVA y régimen con un contador |
| 🔲 | Suscripción en Play Console | Planes base mensual $40 y anual $300, oferta de 7 días gratis en ambos; activar periodo de gracia y cuenta en espera. Requiere la app subida a un canal de prueba |
| 🔲 | Conectar Play ↔ RevenueCat | Cuenta de servicio de Google Cloud (JSON) en RevenueCat; importar productos a la oferta |

#### A2. Código (en este orden; lo que no depende de RevenueCat va primero)
| | Paso | Nota |
|---|---|---|
| 🔲 | 1. ID del paquete en `app.json` | Nuevo dev build; se instala como otra app (base vacía) |
| 🔲 | 2. Límite de 10 recetas en BACK | `saveRecipe` y `duplicateRecipe` rechazan con 10 o más si no es VIP; importar respaldos sí se permite. `createLocalApi(repos, { esVip })`. Pruebas con `esVip` simulado. En la pantalla: mensaje "Llegaste a 10 recetas…" con botón a VIP |
| 🔲 | 3. `useVip()` con modo desarrollo | `src/features/suscripcion/`. Interruptor VIP/gratis en Ajustes → Desarrollo (`__DEV__`) para probar candados sin comprar |
| 🔲 | 4. Candados en la UI | 🛒 y 🏷️ abren la pantalla VIP si no hay suscripción; Compartir: Vitrina y Etiqueta con candado y, sin VIP, la ficha abre en Fiesta (hoy el valor por defecto es Vitrina) |
| 🔲 | 5. Pantalla VIP (`src/app/vip.tsx`) | Beneficios, precios que da Play, "Probar 7 días gratis", "Restaurar compras", texto de renovación automática y cómo cancelar |
| 🔲 | 6. Ajustes → "Tu suscripción" | Estado, "Administrar" (abre Play), **ID para soporte** copiable (para regalar VIP con "Grant" en RevenueCat, ej. a tu novia) |
| 🔲 | 7. RevenueCat real | `npx expo install react-native-purchases`, clave pública de Android en config, iniciar en el layout raíz, escuchar cambios de suscripción. Nuevo dev build |
| 🔲 | 8. Probar compras | Canal de prueba + testers de licencia: comprar, cancelar, vencer, restaurar en otro teléfono, sin internet |

#### A3. Publicación
| | Tarea | Nota |
|---|---|---|
| 🔲 | "Acceso a la app" para el revisor | En inglés: qué es gratis y qué es VIP, y cómo llegar. Acceso VIP con un código promocional de Play o la prueba gratis (confirmar). Nada de códigos secretos en la app |
| 🔲 | Seguridad de datos | Declarar los datos de compra que maneja RevenueCat |
| 🔲 | Prueba cerrada | Cuentas personales nuevas: testers por un periodo antes de producción (verificar números) |

**Estimación del código:** 10–14 h.

### B. Calidad y técnico

| | Tarea | Nota |
|---|---|---|
| 🔲 | Pruebas de migración | Solo hacen falta cuando la app esté publicada: desde la primera migración posterior, fixture con el esquema viejo en `tests/fixtures/` + importar un respaldo de antes (§6.5, §12.2). Antes de publicar se pueden juntar todas las migraciones en una sola |
| 🔲 | Quitar el parche de `react-native-screens` | Al subir a SDK 58 (SDK 57 fija 4.26.2; el arreglo está en 4.29+). Borrar `patches/` y el `postinstall` (D50) |

### C. Cierre de v1 (F6)

- 🔲 Revisión propia de todos los flujos en el teléfono
- 🔲 Rendimiento con 50 recetas de ejemplo
- 🔲 Accesibilidad básica (tamaños de toque, etiquetas)
- 🔲 Build release con R8 y `targetSdkVersion` ≥ 36
- 🔲 Correr `tsc`, `lint` y pruebas

---

## v1.x — Pendiente

Alcance decidido el 2026-10-24 (D53). Los planes están en el ROADMAP §5.1.

| | Función | Horas | Nota |
|---|---|---|---|
| ✅ | **Duplicar receta** | ~2 | Hecho (2026-10-24), falta probar en el teléfono. Ver "Terminado" |
| ✅ | **Plan de compras** (V12, D52, VIP) | 8–10 | Hecho (2026-10-24), falta probar en el teléfono. El candado VIP va en A. Ver "Terminado" |
| ✅ | **Usar tu propio precio** (D54) | 4–5 | Hecho (2026-10-24), falta probar en el teléfono. Ver "Terminado" |
| ✅ | **Recordatorio de respaldo** (D56) | 2–3 | Hecho (2026-10-24), falta probar en el teléfono. Ver "Terminado" |
| ✅ | **Actualizar precios rápido** (D55, VIP) | 4–6 | Hecho (2026-10-24), falta probar en el teléfono. El candado VIP va en A. Ver "Terminado" |

**Fuera por ahora:** categorías, favoritos y sub-recetas (estas últimas en ROADMAP §20, "Posibles mejoras futuras").

---

## Terminado

### Base
- ✅ Expo SDK 57 + Expo Router + TypeScript; dev build y APK de release probados en teléfono
- ✅ Estética de Tienda: colores, pestañas sin ripple, íconos lucide, barra de estado verde, solo tema claro (D27, D34)
- ✅ Teclado sin tapar campos en formularios (D49)
- ✅ Parche temporal por el cierre al guardar una receta (D50)

### Motor de cálculo (`src/core`)
- ✅ Precio de venta con ganancia sobre el costo y redondeo por tramos ($1 / $5 / $10)
- ✅ Entero o por piezas; empaque × piezas; gastos fijos en pesos
- ✅ Conversiones (kg↔g, L↔ml, taza/cda/cdita, kilo↔pieza) y unidades permitidas (D28)
- ✅ "Cobrar el paquete completo" por línea (D29) y "Compra inicial" (D41)
- ✅ Nombres parecidos y duplicados

### Datos
- ✅ SQLite con Drizzle; migraciones que se aplican al abrir
- ✅ Repositorios + servicios detrás de `ApiClient`
- ✅ Sin historial de precios: tablas `ingredient_price_history` y `recipe_price_snapshots` quitadas con la migración `0005_sin_historial` (D51, 2026-10-24)
- ✅ Aviso "precio cambió" en recetas cuando cambia un ingrediente (D46)
- ✅ Ingredientes sugeridos sin precio y datos de ejemplo de desarrollo (D48)
- ✅ Los ejemplos se cargan con la misma API que las pantallas (precio obligatorio, unidades permitidas, piezas por kilo solo de sugeridos) e incluyen casos para probar "precio cambió" y "Pierdes dinero". Una prueba revisa ejemplos y sugeridos (2026-10-24)

### Pantallas
- ✅ **Recetas (V2):** lista, buscador, avisos "Falta precio" y "precio cambió"
- ✅ **Nueva receta (V3):** 3 pasos con costo en vivo
- ✅ **Editar receta:** mismo formulario precargado, desde Resultado
- ✅ **Selector y alta de ingredientes (V4):** sugeridos, autocompletar, aviso de duplicados, "Ya agregado"
- ✅ **Resultado (V5):** precio sugerido, ganancia, redondeo, desglose, compra inicial
- ✅ **Ingredientes (V6):** lista con buscador y filtro "Sin precio"
- ✅ **Detalle de ingrediente (V7):** "Usado en" y botón **Editar** (nombre sin duplicados, paquete del mismo tipo de unidad, precio). Solo si cambia el precio o el paquete avisa a cuántas recetas afecta. Las piezas por kilo y el tipo de unidad no se editan (2026-10-21)
- ✅ **Precio obligatorio** al crear y editar ingredientes, validado en BACK (P19, 2026-10-21). Los avisos "Falta precio" se quedan para datos viejos
- ✅ **Eliminar ingrediente:** bloqueado si alguna receta lo usa (pantalla y BACK)
- ✅ **Eliminar receta:** desde Resultado, con confirmación; se van sus líneas y fotos de precio, los ingredientes se quedan (2026-10-21)
- ✅ **Ajustes (V9):** negocio, ganancia, redondeo y gastos fijos por defecto

### v1.x — Foto del producto + Compartir (V11, 2026-10-21; falta probar en el teléfono)
- ✅ **Foto:** una por receta. Se agrega con el ícono del encabezado de Resultado y solo se ve si existe (tocarla o tocar el ícono: Cambiar / Quitar). Cámara o selector de fotos del sistema (sin permiso de galería), recorte 4:3, reducida a 1024 px en JPEG
- ✅ Se guarda en base64 dentro de SQLite (tabla `recipe_images`), viaja en el respaldo y se borra con la receta (P18/N2 resueltas)
- ✅ **Compartir:** botón bajo el precio. Pide guardar los cambios de ganancia; si no hay foto, avisa
- ✅ Ficha tipo anuncio (degradado azul, negocio arriba, foto con etiqueta de precio): foto, nombre y precio siempre; opcionales "por pieza", negocio, contacto y mensaje. Nunca costos. Se convierte en imagen de 1080 px y se manda con el menú del sistema
- ✅ **Mi negocio** (pantalla aparte, se llega desde una fila en Ajustes): logo (cuadrado, 512 px, en su propia tabla `business_logo`), nombre, WhatsApp o teléfono, redes sociales, zona de entrega y días y horario. Todo opcional
- ✅ **Plantillas de ficha** (`src/features/share/plantillas/`): todas reciben los mismos datos; la elegida se recuerda en "Mi negocio" (`settings.plantilla_ficha`). Tres plantillas con selector arriba de la ficha: **Vitrina** (foto protagonista, nombre en Fraunces sobre la foto, precio en pastilla, datos sobre azul noche), **Fiesta** (rosa mexicano, papel picado en SVG, foto como polaroid, nombre en Pacifico, precio en etiqueta amarilla) y **Etiqueta** (kraft con textura, borde punteado, letras Anton, precio en sello rojo)
- ✅ "Qué incluir" tiene un interruptor por dato y manda a "Mi negocio" si falta algo
- ✅ Contrato separado: `getBusiness`/`updateBusiness` y `getLogo`/`saveLogo`/`removeLogo`; `getSettings` queda solo con los valores de recetas
- Quitados del plan original: Guardar imagen, Copiar texto y Desglose de costos

### v1.x — Duplicar receta (2026-10-24; falta probar en el teléfono)
- ✅ Botón "Duplicar receta" en Resultado, entre Editar y Eliminar. Si hay una ganancia a prueba sin guardar, pide guardarla primero
- ✅ BACK (`api.duplicateRecipe`) copia líneas, piezas, empaque, gastos, notas, ganancia y redondeo; no la foto ni el aviso "precio cambió"
- ✅ Nombre libre "X (copia)", "X (copia 2)"…; copiar una copia no apila sufijos (`nombreDeCopia` en `core/nombres.ts`)
- ✅ La copia reemplaza a la original en la pila y se abre "Editar receta" encima: al guardar o salir se queda en el Resultado de la copia

### v1.x — Plan de compras (V12, D52, 2026-10-24; falta probar en el teléfono)
- ✅ Ícono 🛒 en el encabezado de Recetas (solo en esa pestaña; `HeaderIconButton` en `src/ui`)
- ✅ Pantalla `plan-compras` (título "Lista del súper"): "¿Qué vas a preparar?" con contador "¿Cuántos?" (veces, 1–99) y ✕; "Agregar receta" abre un selector con buscador ("Ya agregada"). No se guarda
- ✅ "Qué comprar" por ingrediente: "Comprar 2 paquetes de 225 g", "Necesitas 450 g · No sobra" y costo; "Total de compra" y aviso si falta algún precio
- ✅ Motor `core/compras.ts`: suma cada ingrediente entre recetas antes de redondear a paquetes; huevo por pieza sale "8 pza (≈500 g)"; desde 1000 g pasa a kg
- ✅ "Compartir lista" como texto con `Share` de React Native
- ✅ `api.getPurchasePlan` valida veces y recetas; la caché cuelga de "pricing", así que cambiar un precio la refresca

### v1.x — Usar tu propio precio (D54, 2026-10-24; falta probar en el teléfono)
- ✅ Switch en Resultado, debajo de Compartir. Encendido: campo "Tu precio" (por pieza si aplica); se ocultan ganancia y redondeo
- ✅ El precio grande es el tuyo ("Sugerido: $X" debajo); el desglose muestra tu ganancia o "⚠ Pierdes $X" en rojo
- ✅ Columna `recipes.precio_propio_centavos` (migración `0006_precio_propio`); se guarda con "Guardar cambios" y se copia al duplicar
- ✅ Se usa en Recetas (precio en rojo y "Pierdes dinero con tu precio") y en la ficha de Compartir
- ✅ Resultado usa `KeyboardAwareScrollView`: el campo sube sobre el teclado

### v1.x — Recordatorio de respaldo (D56, 2026-10-24; falta probar en el teléfono)
- ✅ Ajustes → Mis datos: "Último respaldo: hace N días" o "Aún no haces un respaldo"
- ✅ Aviso en Recetas "Respalda tus recetas" [Respaldar] [Ahora no] solo si hubo cambios después del último respaldo y pasaron 30 días (desde el respaldo o desde el primer dato); "Ahora no" lo esconde 7 días
- ✅ Exportar (guardar o compartir) e importar cuentan como respaldo
- ✅ Regla en `core/recordatorio.ts`; fechas en `settings` (migración `0007_recordatorio_respaldo`); cambios = recetas, ingredientes y fotos (`repos/actividad.ts`)

### v1.x — Actualizar precios rápido (D55, 2026-10-24; falta probar en el teléfono)
- ✅ Ícono 🏷️ en el encabezado de Ingredientes → pantalla `precios`: buscador y cada ingrediente con su precio editable (nombre, presentación)
- ✅ Botón "Guardar N cambios" pegado arriba del teclado (`KeyboardStickyView`); "¿Descartar cambios?" al salir sin guardar
- ✅ `api.updateIngredientPrices`: una transacción; ignora los que no cambiaron ("45" = "45.00"); marca "precio cambió" en las recetas afectadas y avisa cuántas

### Respaldo
- ✅ Exportar el archivo de datos (compartir o guardar)
- ✅ Importar con revisión y migración; "Volver a tus datos"

### Calidad (2026-10-24)
- ✅ Regla ESLint `no-restricted-imports`: `src/app`, `src/ui` y `src/features` no pueden importar `@/core` (R3)
- ✅ `ErrorBoundary` en el layout raíz (`src/ui/error-boundary.tsx`): "Algo salió mal" + Reintentar
- ✅ Prettier con ESLint (guía de Expo): comillas dobles, 120 columnas; `npm run format`. Ignora `drizzle/`, `patches/` y los `.md`

### Pruebas
- ✅ 123 pruebas con Vitest, todas pasan (2026-10-24): motor, repositorios y servicios (estos dos sobre SQLite real en memoria)
