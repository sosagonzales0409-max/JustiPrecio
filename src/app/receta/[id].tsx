import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api, queryKeys } from "@/api";
import type { PricingOptions } from "@/contract/pricing";
import { DesgloseCard } from "@/features/pricing/desglose-card";
import { GananciaPicker } from "@/features/pricing/ganancia-picker";
import { EmptyState } from "@/ui/empty-state";
import { IconChevron } from "@/ui/icons";
import { PrimaryButton } from "@/ui/primary-button";
import { colors, fontSize, radius, spacing } from "@/ui/theme";
import { Toast } from "@/ui/toast";
import { WarningCard } from "@/ui/warning-card";

// Resultado (V5): el precio sugerido de una receta. La ruta /receta/1 trae id = "1".
export default function ResultadoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [verIngredientes, setVerIngredientes] = useState(false);

  // Lo guardado en la receta.
  const guardado = useQuery({ queryKey: queryKeys.pricing(id), queryFn: () => api.getPricing(id) });

  // Al ver el precio, BACK quita el aviso "precio de insumo cambió": Home debe refrescarse.
  const revisado = !!guardado.data;
  useEffect(() => {
    if (revisado) queryClient.invalidateQueries({ queryKey: queryKeys.recipes });
  }, [revisado, queryClient]);

  // Lo que se está probando (null = sin cambios: se usa lo guardado).
  const [opciones, setOpciones] = useState<PricingOptions | null>(null);
  const actuales: PricingOptions | null =
    opciones ?? (guardado.data ? { gananciaPct: guardado.data.gananciaPct, redondear: guardado.data.redondear } : null);

  // BACK recalcula con las opciones elegidas; mientras llega, se ve el resultado anterior.
  const preview = useQuery({
    queryKey: queryKeys.preview(id, actuales?.gananciaPct ?? 0, actuales?.redondear ?? true),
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

  const pricing = preview.data ?? guardado.data;

  if (guardado.isPending) {
    return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  }
  if (!guardado.data || !pricing || !actuales) {
    return (
      <>
        <Stack.Screen options={{ title: "Resultado" }} />
        <EmptyState title="No encontramos esta receta" message="Puede que se haya eliminado." />
      </>
    );
  }

  const huboCambios =
    actuales.gananciaPct !== guardado.data.gananciaPct || actuales.redondear !== guardado.data.redondear;

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: pricing.nombre }} />

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: spacing.xl + insets.bottom }]}>
        {!pricing.completo && (
          <WarningCard
            title={`Falta el precio de: ${pricing.faltantes.join(", ")}`}
            message="El precio sugerido no incluye esos ingredientes."
          />
        )}

        <View style={styles.hero}>
          <Text style={styles.heroLabel}>
            {pricing.venderPorPiezas ? "Precio sugerido por pieza" : "Precio sugerido"}
          </Text>
          <Text style={styles.heroPrice}>{pricing.precioUnitario.display}</Text>
          {pricing.venderPorPiezas && (
            <Text style={styles.heroSub}>
              {pricing.piezas} piezas = {pricing.precioTotal.display} en total
            </Text>
          )}
          {pricing.redondeado && <Text style={styles.heroHint}>Redondeado hacia arriba</Text>}
        </View>

        <Text style={styles.sectionLabel}>Ganancia sobre tu costo</Text>
        <GananciaPicker
          value={actuales.gananciaPct}
          onChange={(gananciaPct) => setOpciones({ ...actuales, gananciaPct })}
        />

        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={styles.switchLabel}>Redondear precio</Text>
            <Text style={styles.hint}>Sube el precio a un número cerrado para no perder ganancia</Text>
          </View>
          <Switch
            value={actuales.redondear}
            onValueChange={(redondear) => setOpciones({ ...actuales, redondear })}
            trackColor={{ false: colors.chipInactive, true: colors.primary }}
            thumbColor={colors.white}
            accessibilityLabel="Redondear precio"
          />
        </View>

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
          <Text style={styles.toggleLabel}>
            {verIngredientes ? "Ocultar ingredientes" : "Ver ingredientes"}
          </Text>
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
          {huboCambios && (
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
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loading: { flex: 1 },
  content: { padding: spacing.lg },
  hero: { alignItems: "center", paddingVertical: spacing.xl },
  heroLabel: { fontSize: fontSize.label, color: colors.textSecondary },
  heroPrice: {
    fontSize: 40,
    fontWeight: "bold",
    color: colors.textPrimary,
    fontVariant: ["tabular-nums"],
    marginTop: spacing.xs,
  },
  heroSub: { fontSize: fontSize.body, color: colors.textPrimary, marginTop: spacing.xs },
  heroHint: { fontSize: fontSize.caption, color: colors.textSecondary, marginTop: spacing.xs },
  sectionLabel: { fontSize: fontSize.label, color: colors.textPrimary, marginBottom: spacing.sm },
  switchRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.xl },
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
