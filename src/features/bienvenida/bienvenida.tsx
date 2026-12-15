import { router } from "expo-router";
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import {
  AccessibilityInfo,
  BackHandler,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { IngredientListItem } from "@/contract/ingredients";
import type { Money, RecipeListItem } from "@/contract/recipes";
import { IngredientCard } from "@/features/ingredients/ingredient-card";
import { GananciaPicker } from "@/features/pricing/ganancia-picker";
import { RecipeCard } from "@/features/recipes/recipe-card";
import {
  IconAddPhoto,
  IconBack,
  IconCart,
  IconIngredients,
  IconPlus,
  IconPrices,
  IconRecipes,
  IconSettings,
  IconShare,
} from "@/ui/icons";
import { PrimaryButton } from "@/ui/primary-button";
import { colors, fontSize, radius, spacing } from "@/ui/theme";

import { marcarBienvenidaVista } from "./marca";

/**
 * Bienvenida: 4 pasos con lo principal de la app (el mismo tutorial que LudyShop).
 *
 * Se abre sola la primera vez (ver marca.ts y la pantalla de Recetas) y desde
 * Ajustes → "Ver tutorial". Es una pantalla encima de la app: cerrarla
 * regresa a donde se abrió.
 *
 * Cada paso enseña una VENTANA con la pantalla en miniatura. Las tarjetas son
 * las reales (RecipeCard, IngredientCard, GananciaPicker) con datos de
 * ejemplo ya formateados; el encabezado y las pestañas son copias chicas.
 * Si cambias esas pantallas, actualiza aquí la réplica.
 *
 * Las ventanas son solo dibujo: no se tocan y el lector de pantalla las salta
 * (el texto de abajo ya explica qué es y dónde está). Los montos son texto
 * fijo de ejemplo: aquí no se calcula nada (R3).
 */

const nada = () => {};
const pesos = (display: string): Money => ({ amount: display.replace(/[$,]/g, ""), currency: "MXN", display });

// ─── Datos de ejemplo (coinciden entre pasos: costo 232.22, ganancia 150%, precio 590) ─

const HARINA: IngredientListItem = {
  id: "ejemplo-harina",
  nombre: "Harina de trigo",
  unidadHabitual: "g",
  unidadesPermitidas: ["g", "kg", "taza"],
  piezasPorKg: null,
  presentacion: "1 kg",
  precioPaquete: pesos("$32.00"),
  costoUnitario: "$0.032/g",
  recetas: 3,
};

const CHOCOLATE: IngredientListItem = {
  ...HARINA,
  id: "ejemplo-chocolate",
  nombre: "Chocolate amargo",
  presentacion: "200 g",
  precioPaquete: null,
  costoUnitario: null,
  recetas: 1,
};

const PASTEL: RecipeListItem = {
  id: "ejemplo-pastel",
  nombre: "Pastel de chocolate",
  venderPorPiezas: false,
  piezas: 1,
  costo: pesos("$232.22"),
  precio: pesos("$590.00"),
  faltantes: [],
  precioCambio: false,
  pierde: false,
};

// ─── Piezas de las réplicas ──────────────────────────────────────────────────

// Marco que recorta la réplica como si fuera el teléfono.
function Ventana({ children }: { children: ReactNode }) {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.ventana}>
      {children}
    </View>
  );
}

// Encabezado azul en chico (el de _layout.tsx).
function MiniEncabezado({
  titulo,
  atras = false,
  iconos = [],
}: {
  titulo: string;
  atras?: boolean;
  iconos?: ReactNode[];
}) {
  return (
    <View style={styles.miniEncabezado}>
      {atras && <IconBack size={22} color={colors.white} />}
      <Text style={styles.miniTitulo} numberOfLines={1}>
        {titulo}
      </Text>
      {iconos.map((icono, i) => (
        <View key={i} style={styles.miniIcono}>
          {icono}
        </View>
      ))}
    </View>
  );
}

// Barra de pestañas en chico ((tabs)/_layout.tsx), con la activa marcada.
function MiniPestanas({ activa }: { activa: "recetas" | "ingredientes" }) {
  const pestana = (clave: typeof activa, etiqueta: string, Icono: typeof IconRecipes) => {
    const on = clave === activa;
    const color = on ? colors.primaryDark : colors.placeholder;
    return (
      <View style={[styles.miniPestana, on && styles.miniPestanaActiva]}>
        <Icono size={18} color={color} />
        <Text style={[styles.miniPestanaTexto, { color }]}>{etiqueta}</Text>
      </View>
    );
  };
  return (
    <View style={styles.miniPestanas}>
      {pestana("recetas", "Recetas", IconRecipes)}
      {pestana("ingredientes", "Ingredientes", IconIngredients)}
    </View>
  );
}

const iconoBlanco = (Icono: typeof IconCart) => <Icono size={18} color={colors.white} />;

// Ícono dentro del texto ("agrega una foto con [▭]"): el mismo que hay que buscar.
function IconoEnTexto({ Icono }: { Icono: typeof IconAddPhoto }) {
  return (
    <View style={styles.iconoEnTexto}>
      <Icono size={14} color={colors.white} />
    </View>
  );
}

const Negrita = ({ children }: { children: ReactNode }) => <Text style={styles.negrita}>{children}</Text>;

// ─── Escenas ─────────────────────────────────────────────────────────────────

// 1. Ingredientes ((tabs)/ingredientes.tsx)
function EscenaIngredientes() {
  return (
    <Ventana>
      <MiniEncabezado titulo="Ingredientes" iconos={[iconoBlanco(IconPrices), iconoBlanco(IconSettings)]} />
      <View style={styles.cuerpo}>
        <IngredientCard ingredient={HARINA} onPress={nada} />
        <IngredientCard ingredient={CHOCOLATE} onPress={nada} />
      </View>
      <MiniPestanas activa="ingredientes" />
    </Ventana>
  );
}

// 2. Recetas ((tabs)/index.tsx)
function EscenaRecetas() {
  return (
    <Ventana>
      <MiniEncabezado titulo="Mis recetas" iconos={[iconoBlanco(IconCart), iconoBlanco(IconSettings)]} />
      <View style={styles.cuerpo}>
        <PrimaryButton label="Nueva receta" icon={<IconPlus color={colors.white} />} onPress={nada} />
        <RecipeCard recipe={PASTEL} />
      </View>
      <MiniPestanas activa="recetas" />
    </Ventana>
  );
}

// 3. Resultado (receta/[id].tsx): precio sugerido y ganancia
function EscenaPrecio() {
  return (
    <Ventana>
      <MiniEncabezado titulo="Pastel de chocolate" atras iconos={[iconoBlanco(IconAddPhoto)]} />
      <View style={styles.cuerpo}>
        <View style={styles.hero}>
          <Text style={styles.heroLabel}>Precio sugerido</Text>
          <Text style={styles.heroPrecio}>$590.00</Text>
          <Text style={styles.heroHint}>Redondeado hacia arriba</Text>
        </View>
        <Text style={styles.gananciaLabel}>Ganancia sobre tu costo</Text>
        <GananciaPicker value={150} onChange={nada} />
        <View style={styles.gananciaFila}>
          <Text style={styles.gananciaTexto}>Tu ganancia</Text>
          <Text style={styles.gananciaTexto}>+$357.78 (154%)</Text>
        </View>
      </View>
    </Ventana>
  );
}

// 4. Resultado → Compartir: foto y botón
function EscenaCompartir() {
  return (
    <Ventana>
      <MiniEncabezado titulo="Pastel de chocolate" atras iconos={[iconoBlanco(IconAddPhoto)]} />
      <View style={styles.cuerpo}>
        <View style={styles.foto}>
          <IconAddPhoto size={40} color={colors.primary} />
          <Text style={styles.fotoTexto}>Tu foto aquí</Text>
        </View>
        <View style={styles.hero}>
          <Text style={styles.heroLabel}>Precio sugerido</Text>
          <Text style={styles.heroPrecio}>$590.00</Text>
        </View>
        <PrimaryButton label="Compartir" icon={<IconShare />} onPress={nada} />
      </View>
    </Ventana>
  );
}

// ─── Pasos ───────────────────────────────────────────────────────────────────

interface Paso {
  clave: string;
  titulo: string;
  Escena: ComponentType;
  texto: ReactNode;
}

const PASOS: Paso[] = [
  {
    clave: "ingredientes",
    titulo: "Anota lo que compras",
    Escena: EscenaIngredientes,
    texto: (
      <>
        En <Negrita>Ingredientes</Negrita> pon cuánto pagaste por cada paquete. Si a alguno le falta precio, te
        avisamos.
      </>
    ),
  },
  {
    clave: "recetas",
    titulo: "Arma tu receta",
    Escena: EscenaRecetas,
    texto: (
      <>
        Toca <Negrita>Nueva receta</Negrita>, elige tus ingredientes y cuánto usas de cada uno. Nosotros sacamos el
        costo.
      </>
    ),
  },
  {
    clave: "precio",
    titulo: "Sabe cuánto cobrar",
    Escena: EscenaPrecio,
    texto: (
      <>
        Elige cuánto quieres <Negrita>ganar</Negrita> y te damos el precio. Si ya tienes un precio, revisa si de verdad
        ganas.
      </>
    ),
  },
  {
    clave: "compartir",
    titulo: "Comparte tu precio",
    Escena: EscenaCompartir,
    texto: (
      <>
        Agrega una foto con <IconoEnTexto Icono={IconAddPhoto} /> y toca <Negrita>Compartir</Negrita>: se arma una ficha
        lista para mandar a tus clientes.
      </>
    ),
  },
];

const ULTIMO = PASOS.length - 1;

// ─── Pantalla ────────────────────────────────────────────────────────────────

export function Bienvenida() {
  const insets = useSafeAreaInsets();
  const lista = useRef<FlatList<Paso>>(null);
  const [indice, setIndice] = useState(0);
  const [ancho, setAncho] = useState(0); // cada paso ocupa el ancho completo
  const [sinAnimaciones, setSinAnimaciones] = useState(false); // "Quitar animaciones" de Android

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setSinAnimaciones)
      .catch(() => {});
    // Cualquier salida (Saltar, Atrás, Empezar) cuenta como vista.
    return marcarBienvenidaVista;
  }, []);

  const irA = (i: number) => {
    setIndice(i);
    lista.current?.scrollToOffset({ offset: i * ancho, animated: !sinAnimaciones });
  };

  // El Atrás del sistema regresa al paso anterior; en el primero cierra la bienvenida.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (indice === 0) return false;
      irA(indice - 1);
      return true;
    });
    return () => sub.remove();
  });

  // Al soltar el deslizamiento: qué paso quedó a la vista.
  const alTerminarDeslizar = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!ancho) return;
    const i = Math.round(e.nativeEvent.contentOffset.x / ancho);
    if (i !== indice) setIndice(i);
  };

  const cerrar = () => router.back();

  return (
    <View style={[styles.pantalla, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* "Saltar" arriba a la derecha; en el último paso sobra. */}
      <View style={styles.barraSaltar}>
        {indice !== ULTIMO && (
          <Pressable accessibilityRole="button" onPress={cerrar} hitSlop={8} style={styles.saltar}>
            <Text style={styles.saltarTexto}>Saltar</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.flex} onLayout={(e) => setAncho(e.nativeEvent.layout.width)}>
        {ancho > 0 && (
          <FlatList
            ref={lista}
            data={PASOS}
            keyExtractor={(p) => p.clave}
            extraData={ancho}
            horizontal
            pagingEnabled
            bounces={false}
            overScrollMode="never"
            showsHorizontalScrollIndicator={false}
            getItemLayout={(_, i) => ({ length: ancho, offset: ancho * i, index: i })}
            onMomentumScrollEnd={alTerminarDeslizar}
            renderItem={({ item: { Escena, titulo, texto } }) => (
              <ScrollView
                style={{ width: ancho }}
                contentContainerStyle={styles.paso}
                showsVerticalScrollIndicator={false}>
                <View style={styles.pasoContenido}>
                  <Escena />
                  <Text accessibilityRole="header" style={styles.titulo}>
                    {titulo}
                  </Text>
                  <Text style={styles.texto}>{texto}</Text>
                </View>
              </ScrollView>
            )}
          />
        )}
      </View>

      <View style={styles.pie}>
        <View accessible accessibilityLabel={`Paso ${indice + 1} de ${PASOS.length}`} style={styles.puntos}>
          {PASOS.map((p, i) => (
            <View key={p.clave} style={[styles.punto, i === indice && styles.puntoActivo]} />
          ))}
        </View>
        {indice === ULTIMO ? (
          <PrimaryButton label="Empezar" onPress={cerrar} />
        ) : (
          <PrimaryButton label="Siguiente" onPress={() => irA(indice + 1)} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  barraSaltar: { height: 48, flexDirection: "row", justifyContent: "flex-end", paddingHorizontal: spacing.sm },
  saltar: { height: 48, minWidth: 48, paddingHorizontal: spacing.lg, justifyContent: "center", alignItems: "center" },
  saltarTexto: { fontSize: fontSize.label, fontWeight: "bold", color: colors.primaryDark },
  paso: { flexGrow: 1, justifyContent: "center", paddingHorizontal: spacing.xxl, paddingVertical: spacing.lg },
  pasoContenido: { width: "100%", maxWidth: 420, alignSelf: "center" },
  titulo: {
    fontSize: fontSize.splash,
    fontWeight: "bold",
    color: colors.textPrimary,
    marginTop: spacing.xxl + spacing.sm,
  },
  texto: { fontSize: fontSize.label, lineHeight: 26, color: colors.textSecondary, marginTop: spacing.sm },
  negrita: { fontWeight: "bold", color: colors.textPrimary },
  iconoEnTexto: {
    width: 26,
    height: 22,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    transform: [{ translateY: 4 }],
  },
  pie: { paddingHorizontal: spacing.xxl, paddingTop: spacing.md, paddingBottom: spacing.lg },
  puntos: { flexDirection: "row", justifyContent: "center", gap: spacing.sm, marginBottom: spacing.lg },
  punto: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.inputBorder },
  puntoActivo: { width: 24, backgroundColor: colors.primary },

  // Réplicas
  ventana: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.background,
    overflow: "hidden",
  },
  miniEncabezado: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.primary,
  },
  miniTitulo: { flex: 1, fontSize: fontSize.label, fontWeight: "bold", color: colors.white },
  miniIcono: { width: 28, alignItems: "center" },
  cuerpo: { padding: spacing.md, paddingTop: spacing.sm },
  miniPestanas: {
    flexDirection: "row",
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
  },
  miniPestana: { flex: 1, alignItems: "center", paddingVertical: spacing.sm, gap: 2 },
  miniPestanaActiva: { backgroundColor: colors.primarySoft },
  miniPestanaTexto: { fontSize: fontSize.small - 1, fontWeight: "600" },
  hero: { alignItems: "center", paddingVertical: spacing.md },
  heroLabel: { fontSize: fontSize.body, color: colors.textSecondary },
  heroPrecio: { fontSize: 32, fontWeight: "bold", color: colors.textPrimary, fontVariant: ["tabular-nums"] },
  heroHint: { fontSize: fontSize.caption, color: colors.textSecondary },
  gananciaLabel: { fontSize: fontSize.body, color: colors.textPrimary, marginBottom: spacing.sm },
  gananciaFila: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  gananciaTexto: { fontSize: fontSize.body, fontWeight: "bold", color: colors.success },
  foto: {
    height: 110,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.xs,
  },
  fotoTexto: { fontSize: fontSize.caption, fontWeight: "600", color: colors.primaryDark },
});
