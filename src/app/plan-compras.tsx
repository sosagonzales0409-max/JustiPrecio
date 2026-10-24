import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api, queryKeys } from "@/api";
import { VECES_MAX, type PurchasePlan } from "@/contract/purchase";
import { RecipePicker } from "@/features/purchase/recipe-picker";
import { IconClose, IconPlus, IconShare } from "@/ui/icons";
import { NumericStepper } from "@/ui/numeric-stepper";
import { PrimaryButton } from "@/ui/primary-button";
import { colors, fontSize, radius, spacing } from "@/ui/theme";
import { Toast } from "@/ui/toast";
import { WarningCard } from "@/ui/warning-card";

interface Elegida {
  id: string;
  nombre: string;
  veces: number;
}

// Texto para WhatsApp o notas: solo junta lo que BACK ya escribió.
const textoLista = (plan: PurchasePlan) =>
  [
    "Lista del súper",
    ...plan.lineas.map((l) => `• ${l.nombre}: ${l.comprar}${l.costo ? ` (${l.costo.display})` : ""}`),
    `Total: ${plan.total.display}${plan.completo ? "" : " (incompleto)"}`,
  ].join("\n");

// Plan de compras (V12, D52): qué comprar para hacer una o varias recetas.
// Las recetas elegidas no se guardan: al salir de la pantalla se pierden.
export default function PlanComprasScreen() {
  const insets = useSafeAreaInsets();
  const [elegidas, setElegidas] = useState<Elegida[]>([]);
  const [eligiendo, setEligiendo] = useState(false);

  const entrada = elegidas.map(({ id, veces }) => ({ id, veces }));
  // Cada cambio de recetas o de veces lo vuelve a pedir; mientras llega, se ve el anterior.
  const plan = useQuery({
    queryKey: queryKeys.purchasePlan(entrada),
    queryFn: () => api.getPurchasePlan({ recetas: entrada }),
    enabled: entrada.length > 0,
    placeholderData: keepPreviousData,
  });

  const cambiarVeces = (id: string, veces: number) =>
    setElegidas((actuales) => actuales.map((e) => (e.id === id ? { ...e, veces } : e)));
  const quitar = (id: string) => setElegidas((actuales) => actuales.filter((e) => e.id !== id));

  const compartir = async () => {
    if (!plan.data) return;
    try {
      await Share.share({ message: textoLista(plan.data) });
    } catch {
      Toast.show("No se pudo compartir la lista", "error");
    }
  };

  const datos = elegidas.length > 0 ? plan.data : undefined;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: spacing.xl + insets.bottom }]}>
        <Text style={styles.sectionLabel}>¿Qué vas a preparar?</Text>
        <View style={styles.card}>
          {elegidas.length === 0 && <Text style={styles.hint}>Agrega lo que vas a preparar y te digo qué comprar</Text>}
          {elegidas.map((e, i) => (
            <View key={e.id} style={[styles.receta, i > 0 && styles.divider]}>
              <View style={styles.recetaTop}>
                <Text style={styles.recetaNombre} numberOfLines={2}>
                  {e.nombre}
                </Text>
                <Pressable onPress={() => quitar(e.id)} hitSlop={8} accessibilityLabel={`Quitar ${e.nombre}`}>
                  <IconClose />
                </Pressable>
              </View>
              <View style={styles.vecesRow}>
                <Text style={styles.vecesLabel}>¿Cuántos?</Text>
                <NumericStepper
                  value={e.veces}
                  min={1}
                  max={VECES_MAX}
                  onChange={(veces) => cambiarVeces(e.id, veces)}
                  accessibilityLabel={`Cuántos ${e.nombre} vas a preparar`}
                />
              </View>
            </View>
          ))}
          <PrimaryButton
            label="Agregar receta"
            variant="secondary"
            icon={<IconPlus />}
            onPress={() => setEligiendo(true)}
            style={styles.agregar}
          />
        </View>

        {elegidas.length > 0 && plan.isPending && <ActivityIndicator style={styles.loading} color={colors.primary} />}
        {elegidas.length > 0 && plan.isError && <Text style={styles.error}>{plan.error.message}</Text>}

        {datos && (
          <>
            {!datos.completo && (
              <WarningCard
                title={`Falta el precio de: ${datos.faltantes.join(", ")}`}
                message="No está sumado en el total de compra."
              />
            )}

            <Text style={styles.sectionLabel}>Qué comprar</Text>
            <View style={styles.card}>
              {datos.lineas.map((l, i) => (
                <View key={l.ingredienteId} style={[styles.linea, i > 0 && styles.divider]}>
                  <View style={styles.lineaTop}>
                    <Text style={styles.lineaNombre}>{l.nombre}</Text>
                    <Text style={[styles.lineaCosto, !l.costo && styles.sinPrecio]}>
                      {l.costo ? l.costo.display : "—"}
                    </Text>
                  </View>
                  <Text style={styles.lineaComprar}>Comprar {l.comprar}</Text>
                  <Text style={styles.lineaDato}>
                    Necesitas {l.necesitas} · {l.sobra ? `Sobran ${l.sobra}` : "No sobra"}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total de compra</Text>
              <Text style={styles.totalValue}>
                {datos.total.display}
                {!datos.completo && " (incompleto)"}
              </Text>
            </View>

            <PrimaryButton label="Compartir lista" icon={<IconShare />} onPress={compartir} />
          </>
        )}
      </ScrollView>

      <RecipePicker
        visible={eligiendo}
        yaAgregadas={elegidas.map((e) => e.id)}
        onClose={() => setEligiendo(false)}
        onSelect={({ id, nombre }) => setElegidas((actuales) => [...actuales, { id, nombre, veces: 1 }])}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.lg },
  loading: { marginTop: spacing.xl },
  sectionLabel: {
    fontSize: fontSize.label,
    fontWeight: "bold",
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  hint: { fontSize: fontSize.body, color: colors.textSecondary, textAlign: "center", marginBottom: spacing.md },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  receta: { paddingVertical: spacing.md },
  recetaTop: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  recetaNombre: { flex: 1, fontSize: fontSize.itemTitle, fontWeight: "bold", color: colors.textPrimary },
  vecesRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.sm },
  vecesLabel: { fontSize: fontSize.label, color: colors.textSecondary },
  agregar: { marginTop: spacing.sm },
  error: { fontSize: fontSize.body, color: colors.danger, textAlign: "center", marginTop: spacing.lg },
  linea: { paddingVertical: spacing.md },
  lineaTop: { flexDirection: "row", justifyContent: "space-between", gap: spacing.sm },
  lineaNombre: { flex: 1, fontSize: fontSize.body, fontWeight: "bold", color: colors.textPrimary },
  lineaCosto: { fontSize: fontSize.body, color: colors.textPrimary, fontVariant: ["tabular-nums"] },
  sinPrecio: { color: colors.warning },
  lineaDato: { fontSize: fontSize.caption, color: colors.textSecondary, marginTop: 2 },
  lineaComprar: { fontSize: fontSize.body, fontWeight: "600", color: colors.textPrimary, marginTop: 2 },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.xs,
  },
  totalLabel: { fontSize: fontSize.itemTitle, fontWeight: "bold", color: colors.textPrimary },
  totalValue: {
    flexShrink: 1,
    fontSize: fontSize.itemTitle,
    fontWeight: "bold",
    color: colors.textPrimary,
    textAlign: "right",
    fontVariant: ["tabular-nums"],
  },
});
