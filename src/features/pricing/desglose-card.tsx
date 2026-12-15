import { StyleSheet, Text, View } from "react-native";

import type { RecipePricing } from "@/contract/pricing";
import { IconWarning } from "@/ui/icons";
import { card, colors, fontSize, spacing } from "@/ui/theme";

// "En qué se va el costo" y la ganancia real. Solo pinta lo que llega de BACK.
export function DesgloseCard({ pricing }: { pricing: RecipePricing }) {
  const { venderPorPiezas, piezas } = pricing;
  const empaqueLabel = venderPorPiezas ? `Empaque (${piezas} × ${pricing.empaqueUnitario.display})` : "Empaque";

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Desglose</Text>
      <Fila label="Ingredientes" value={pricing.costoIngredientes.display} />
      <Fila label="Gastos fijos" value={pricing.gastosFijos.display} />
      <Fila label={empaqueLabel} value={pricing.empaque.display} />
      <View style={styles.divider} />
      <Fila label="Costo total" value={pricing.costoTotal.display} bold />
      {venderPorPiezas && <Fila label={`Precio total (${piezas} piezas)`} value={pricing.precioTotal.display} bold />}
      {pricing.perdida ? (
        <View style={styles.ganancia}>
          <View style={styles.pierdeRow}>
            <IconWarning color={colors.danger} size={fontSize.label} />
            <Text style={[styles.gananciaLabel, styles.pierde]}>Pierdes</Text>
          </View>
          <Text style={[styles.gananciaValue, styles.pierde]}>{pricing.perdida.display}</Text>
        </View>
      ) : (
        <View style={styles.ganancia}>
          <Text style={styles.gananciaLabel}>Tu ganancia</Text>
          <Text style={styles.gananciaValue}>
            +{pricing.ganancia.display} ({pricing.gananciaPctReal}%)
          </Text>
        </View>
      )}
    </View>
  );
}

function Fila({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.label, bold && styles.bold]}>{label}</Text>
      <Text style={[styles.value, bold && styles.bold]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...card,
    marginTop: spacing.xl,
    padding: spacing.lg,
  },
  pierdeRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  title: { fontSize: fontSize.label, fontWeight: "bold", color: colors.textPrimary, marginBottom: spacing.sm },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: spacing.xs },
  label: { flex: 1, fontSize: fontSize.body, color: colors.textSecondary },
  value: { fontSize: fontSize.body, color: colors.textPrimary, fontVariant: ["tabular-nums"] },
  bold: { fontWeight: "bold", color: colors.textPrimary },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.xs },
  ganancia: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  gananciaLabel: { fontSize: fontSize.label, fontWeight: "bold", color: colors.success },
  gananciaValue: {
    fontSize: fontSize.label,
    fontWeight: "bold",
    color: colors.success,
    fontVariant: ["tabular-nums"],
  },
  pierde: { color: colors.danger },
});
