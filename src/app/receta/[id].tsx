import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api, queryKeys } from "@/api";
import { precioPropioSchema, type PricingOptions, type RecipePricing } from "@/contract/pricing";
import { RecipeLimitError } from "@/contract/recipes";
import { PhotoHeaderButton, RecipePhoto } from "@/features/photo/recipe-photo";
import { useFotoReceta } from "@/features/photo/use-foto-receta";
import { DesgloseCard } from "@/features/pricing/desglose-card";
import { GananciaPicker } from "@/features/pricing/ganancia-picker";
import { showRecipeLimit } from "@/features/suscripcion/paywall";
import { EmptyState } from "@/ui/empty-state";
import { IconChevron, IconShare } from "@/ui/icons";
import { MoneyField } from "@/ui/money-field";
import { PrimaryButton } from "@/ui/primary-button";
import { colors, fontSize, radius, spacing } from "@/ui/theme";
import { Toast } from "@/ui/toast";
import { WarningCard } from "@/ui/warning-card";

// Lo que se mueve en pantalla. "Tu precio" se guarda como texto mientras se escribe.
interface Prueba {
  gananciaPct: number;
  redondear: boolean;
  usarPropio: boolean;
  textoPropio: string;
}

const desdeGuardado = (p: RecipePricing): Prueba => ({
  gananciaPct: p.gananciaPct,
  redondear: p.redondear,
  usarPropio: p.precioPropio !== null,
  textoPropio: p.precioPropio ?? "",
});

// "450" y "450.00" son el mismo precio.
const mismoPrecio = (a: string | null, b: string | null) =>
  a === null || b === null ? a === b : Number(a) === Number(b);

// Resultado (V5): el precio sugerido de una receta. La ruta /receta/1 trae id = "1".
export default function ResultadoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [verIngredientes, setVerIngredientes] = useState(false);
  const fotoReceta = useFotoReceta(id);

  // Lo guardado en la receta.
  const guardado = useQuery({ queryKey: queryKeys.pricing(id), queryFn: () => api.getPricing(id) });

  // Al ver el precio, BACK quita el aviso "precio de insumo cambió": Home debe refrescarse.
  const revisado = !!guardado.data;
  useEffect(() => {
    if (revisado) queryClient.invalidateQueries({ queryKey: queryKeys.recipes });
  }, [revisado, queryClient]);

  // Lo que se está probando (null = sin cambios: se usa lo guardado).
  const [prueba, setPrueba] = useState<Prueba | null>(null);
  const actual: Prueba | null = prueba ?? (guardado.data ? desdeGuardado(guardado.data) : null);
  // Mientras "tu precio" esté vacío o a medias, se calcula con el sugerido y no se puede guardar.
  const precioValido = !!actual && precioPropioSchema.safeParse(actual.textoPropio).success;
  const faltaPrecio = !!actual?.usarPropio && !precioValido;
  const actuales: PricingOptions | null = actual && {
    gananciaPct: actual.gananciaPct,
    redondear: actual.redondear,
    precioPropio: actual.usarPropio && precioValido ? actual.textoPropio.trim() : null,
  };

  // BACK recalcula con las opciones elegidas; mientras llega, se ve el resultado anterior.
  const preview = useQuery({
    queryKey: queryKeys.preview(id, actuales),
    queryFn: () => api.previewPricing(id, actuales!),
    enabled: !!actuales,
    placeholderData: keepPreviousData,
  });

  const guardar = useMutation({
    mutationFn: (o: PricingOptions) => api.saveSaleOptions(id, o),
    onSuccess: () => {
      // Home y este Resultado deben volver a pedir sus datos.
      queryClient.invalidateQueries({ queryKey: queryKeys.recipes });
      queryClient.invalidateQueries({ queryKey: queryKeys.pricing(id) });
      Toast.show("Cambios guardados");
      router.dismissTo("/");
    },
    onError: () => Toast.show("No se pudieron guardar los cambios", "error"),
  });

  const eliminar = useMutation({
    mutationFn: () => api.deleteRecipe(id),
    onSuccess: () => {
      // Recetas y el "Usado en" de los ingredientes cambian. El precio de esta
      // receta no se invalida: volvería a pedirse mientras la pantalla se cierra.
      queryClient.invalidateQueries({ queryKey: queryKeys.recipes });
      queryClient.invalidateQueries({ queryKey: queryKeys.ingredients });
      Toast.show("Receta eliminada");
      router.dismissTo("/");
    },
    onError: (error) => Toast.show(error.message, "error"),
  });

  const duplicar = useMutation({
    mutationFn: () => api.duplicateRecipe(id),
    onSuccess: ({ id: copia }) => {
      // Recetas y el "Usado en" de los ingredientes cambian.
      queryClient.invalidateQueries({ queryKey: queryKeys.recipes });
      queryClient.invalidateQueries({ queryKey: queryKeys.ingredients });
      Toast.show("Receta duplicada");
      // La copia toma el lugar de la original y Editar se abre encima:
      // al guardar o salir de Editar se regresa al Resultado de la copia.
      router.replace({ pathname: "/receta/[id]", params: { id: copia } });
      router.push({ pathname: "/receta/editar/[id]", params: { id: copia } });
    },
    onError: (error) => {
      if (error instanceof RecipeLimitError) showRecipeLimit(() => duplicar.mutate());
      else Toast.show(error.message, "error");
    },
  });

  const pricing = preview.data ?? guardado.data;

  if (guardado.isPending) {
    return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  }
  if (!guardado.data || !pricing || !actual || !actuales) {
    return (
      <>
        <Stack.Screen options={{ title: "Resultado" }} />
        <EmptyState title="No encontramos esta receta" message="Puede que se haya eliminado." />
      </>
    );
  }

  const huboCambios =
    faltaPrecio ||
    actuales.gananciaPct !== guardado.data.gananciaPct ||
    actuales.redondear !== guardado.data.redondear ||
    !mismoPrecio(actuales.precioPropio, guardado.data.precioPropio);
  const cambiar = (cambio: Partial<Prueba>) => setPrueba({ ...actual, ...cambio });

  const confirmarEliminar = () => {
    Alert.alert("¿Eliminar receta?", `«${pricing.nombre}» se borrará. Tus ingredientes no se borran.`, [
      { text: "Cancelar", style: "cancel" },
      { text: "Eliminar", style: "destructive", onPress: () => eliminar.mutate() },
    ]);
  };

  // La copia lleva la ganancia guardada: si hay otra a prueba, que se decida antes.
  const duplicarReceta = () => {
    if (huboCambios) {
      Alert.alert("Cambios sin guardar", "Guarda los cambios para duplicar esta receta.");
      return;
    }
    if (!duplicar.isPending) duplicar.mutate();
  };

  // La ficha usa el precio guardado y siempre lleva foto.
  const compartir = () => {
    if (huboCambios) {
      Alert.alert("Cambios sin guardar", "Guarda los cambios para compartir este precio.");
      return;
    }
    if (!fotoReceta.foto) {
      Alert.alert("Falta la foto", "Agrégala con el ícono de arriba para poder compartir.");
      return;
    }
    router.push({ pathname: "/receta/compartir/[id]", params: { id } });
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: pricing.nombre, headerRight: () => <PhotoHeaderButton {...fotoReceta} /> }} />

      {/* "Tu precio" (D54) es un campo: al enfocarlo, la pantalla sube sobre el teclado (D49). */}
      <KeyboardAwareScrollView
        bottomOffset={spacing.lg}
        contentContainerStyle={[styles.content, { paddingBottom: spacing.xl + insets.bottom }]}
        keyboardShouldPersistTaps="handled">
        {!pricing.completo && (
          <WarningCard
            title={`Falta el precio de: ${pricing.faltantes.join(", ")}`}
            message="El precio sugerido no incluye esos ingredientes."
          />
        )}

        <RecipePhoto {...fotoReceta} />

        <View style={styles.hero}>
          <Text style={styles.heroLabel}>
            {pricing.precioPropio !== null ? "Tu precio" : "Precio sugerido"}
            {pricing.venderPorPiezas && " por pieza"}
          </Text>
          <Text style={[styles.heroPrice, pricing.perdida && styles.heroPierde]}>{pricing.precioUnitario.display}</Text>
          {pricing.venderPorPiezas && (
            <Text style={styles.heroSub}>
              {pricing.piezas} piezas = {pricing.precioTotal.display} en total
            </Text>
          )}
          {pricing.precioPropio !== null ? (
            <Text style={styles.heroHint}>Sugerido: {pricing.precioSugerido.display}</Text>
          ) : (
            pricing.redondeado && <Text style={styles.heroHint}>Redondeado hacia arriba</Text>
          )}
        </View>

        <PrimaryButton label="Compartir" icon={<IconShare />} onPress={compartir} style={styles.share} />

        <View style={[styles.switchRow, styles.primerSwitch]}>
          <View style={styles.switchText}>
            <Text style={styles.switchLabel}>Usar tu propio precio</Text>
            <Text style={styles.hint}>Mira cuánto ganas con el precio al que ya vendes</Text>
          </View>
          <Switch
            value={actual.usarPropio}
            onValueChange={(usarPropio) => cambiar({ usarPropio })}
            trackColor={{ false: colors.chipInactive, true: colors.primary }}
            thumbColor={colors.white}
            accessibilityLabel="Usar tu propio precio"
          />
        </View>

        {actual.usarPropio ? (
          <View style={styles.precioPropio}>
            <MoneyField
              label={pricing.venderPorPiezas ? "Tu precio por pieza" : "Tu precio"}
              value={actual.textoPropio}
              onChange={(textoPropio) => cambiar({ textoPropio })}
              error={faltaPrecio && actual.textoPropio.trim() !== "" ? "Precio no válido" : undefined}
            />
          </View>
        ) : (
          <>
            <Text style={[styles.sectionLabel, styles.gananciaLabel]}>Ganancia sobre tu costo</Text>
            <GananciaPicker value={actual.gananciaPct} onChange={(gananciaPct) => cambiar({ gananciaPct })} />

            <View style={styles.switchRow}>
              <View style={styles.switchText}>
                <Text style={styles.switchLabel}>Redondear precio</Text>
                <Text style={styles.hint}>Sube el precio a un número cerrado para no perder ganancia</Text>
              </View>
              <Switch
                value={actual.redondear}
                onValueChange={(redondear) => cambiar({ redondear })}
                trackColor={{ false: colors.chipInactive, true: colors.primary }}
                thumbColor={colors.white}
                accessibilityLabel="Redondear precio"
              />
            </View>
          </>
        )}

        <DesgloseCard pricing={pricing} />

        {/* Fuera del desglose: es lo que se gasta en el súper, no el costo. */}
        <View style={styles.compra}>
          <View style={styles.compraRow}>
            <Text style={styles.compraLabel}>Compra inicial</Text>
            <Text style={styles.compraValue}>
              {pricing.compraInicial.display}
              {pricing.faltantes.length > 0 && ` (sin ${pricing.faltantes.join(", ")})`}
            </Text>
          </View>
          <Text style={styles.hint}>Alcanza para varias recetas</Text>
        </View>

        <Pressable
          onPress={() => setVerIngredientes((v) => !v)}
          style={styles.toggle}
          accessibilityRole="button"
          accessibilityState={{ expanded: verIngredientes }}>
          <Text style={styles.toggleLabel}>{verIngredientes ? "Ocultar ingredientes" : "Ver ingredientes"}</Text>
          <IconChevron
            color={colors.primary}
            style={{ transform: [{ rotate: verIngredientes ? "-90deg" : "90deg" }] }}
          />
        </Pressable>
        {verIngredientes && (
          <View style={styles.lineas}>
            {pricing.lineas.map((l, i) => (
              <View key={`${l.nombre}-${i}`} style={styles.linea}>
                <Text style={styles.lineaNombre}>
                  {l.nombre} <Text style={styles.lineaCantidad}>· {l.cantidad}</Text>
                </Text>
                <Text style={[styles.lineaCosto, !l.costo && styles.sinPrecio]}>
                  {l.costo ? l.costo.display : "sin precio"}
                </Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.actions}>
          {huboCambios && !faltaPrecio && (
            <PrimaryButton
              label={guardar.isPending ? "Guardando…" : "Guardar cambios"}
              onPress={() => !guardar.isPending && guardar.mutate(actuales)}
            />
          )}
          <PrimaryButton
            label="Editar receta"
            variant="secondary"
            onPress={() => router.push({ pathname: "/receta/editar/[id]", params: { id } })}
          />
          <PrimaryButton
            label={duplicar.isPending ? "Duplicando…" : "Duplicar receta"}
            variant="secondary"
            onPress={duplicarReceta}
          />
          <PrimaryButton
            label={eliminar.isPending ? "Eliminando…" : "Eliminar receta"}
            variant="secondary"
            onPress={() => !eliminar.isPending && confirmarEliminar()}
          />
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loading: { flex: 1 },
  content: { padding: spacing.lg },
  hero: { alignItems: "center", paddingVertical: spacing.xl },
  share: { marginBottom: spacing.xl },
  heroLabel: { fontSize: fontSize.label, color: colors.textSecondary },
  heroPrice: {
    fontSize: 40,
    fontWeight: "bold",
    color: colors.textPrimary,
    fontVariant: ["tabular-nums"],
    marginTop: spacing.xs,
  },
  heroPierde: { color: colors.danger },
  heroSub: { fontSize: fontSize.body, color: colors.textPrimary, marginTop: spacing.xs },
  heroHint: { fontSize: fontSize.caption, color: colors.textSecondary, marginTop: spacing.xs },
  sectionLabel: { fontSize: fontSize.label, color: colors.textPrimary, marginBottom: spacing.sm },
  switchRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.xl },
  primerSwitch: { marginTop: 0 },
  precioPropio: { marginTop: spacing.lg },
  gananciaLabel: { marginTop: spacing.xl },
  switchText: { flex: 1 },
  switchLabel: { fontSize: fontSize.label, color: colors.textPrimary },
  hint: { fontSize: fontSize.caption, color: colors.textSecondary, marginTop: 2 },
  compra: { marginTop: spacing.lg, paddingHorizontal: spacing.lg },
  compraRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  compraLabel: { fontSize: fontSize.body, color: colors.textSecondary },
  compraValue: {
    flexShrink: 1,
    textAlign: "right",
    fontSize: fontSize.body,
    fontWeight: "bold",
    color: colors.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  toggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.lg,
    paddingVertical: spacing.sm,
  },
  toggleLabel: { fontSize: fontSize.label, fontWeight: "bold", color: colors.primary },
  lineas: { backgroundColor: colors.card, borderRadius: radius.md, paddingHorizontal: spacing.lg },
  linea: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  lineaNombre: { flex: 1, fontSize: fontSize.body, color: colors.textPrimary },
  lineaCantidad: { color: colors.textSecondary },
  lineaCosto: { fontSize: fontSize.body, color: colors.textPrimary, fontVariant: ["tabular-nums"] },
  sinPrecio: { color: colors.warning, fontWeight: "600" },
  actions: { gap: spacing.md, marginTop: spacing.xl },
});
