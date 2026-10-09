import { Controller, type Control } from "react-hook-form";
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";

import { EQUIVALENCIA_MEDIDA, UNIDAD_LABEL, type Unidad } from "@/contract/ingredients";
import { Chip } from "@/ui/chip";
import { IconTrash } from "@/ui/icons";
import { colors, fontSize, radius, spacing } from "@/ui/theme";

import type { RecipeForm } from "./schema";

interface Props {
  control: Control<RecipeForm>;
  index: number;
  nombre: string;
  unidades: Unidad[]; // solo las compatibles con cómo se compró (D28)
  piezasPorKg: number | null; // si se compró por peso y se usa por pieza (D26)
  costo: string; // ya calculado por BACK: "$5.50", "sin precio" o "—"
  onRemove: () => void;
}

// Nota bajo la unidad elegida: equivalencia de la medida de cocina o la
// estimación de piezas por kilo.
function notaDeUnidad(unidad: Unidad, piezasPorKg: number | null): string | null {
  if (unidad === "pza" && piezasPorKg) return `≈${piezasPorKg} pzas por kg (estimado)`;
  const equivalencia = EQUIVALENCIA_MEDIDA[unidad];
  return equivalencia ? `Se considera ${equivalencia}` : null;
}

// Una línea del Paso 2: nombre, cantidad, unidad y costo.
export function IngredientLine({ control, index, nombre, unidades, piezasPorKg, costo, onRemove }: Props) {
  const conCosto = costo.startsWith("$");
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.name} numberOfLines={1}>
          {nombre}
        </Text>
        <Pressable
          onPress={onRemove}
          hitSlop={8}
          style={styles.remove}
          accessibilityRole="button"
          accessibilityLabel={`Quitar ${nombre}`}>
          <IconTrash />
        </Pressable>
      </View>

      <View style={styles.amountRow}>
        <Controller
          control={control}
          name={`items.${index}.cantidad`}
          render={({ field, fieldState }) => (
            <View>
              <TextInput
                value={field.value}
                // Algunos teclados escriben coma decimal; se guarda con punto.
                onChangeText={(text) => field.onChange(text.replace(",", "."))}
                onBlur={field.onBlur}
                placeholder="0"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                accessibilityLabel={`Cantidad de ${nombre}`}
                style={[styles.amountInput, !!fieldState.error && styles.inputError]}
              />
              {!!fieldState.error && <Text style={styles.error}>{fieldState.error.message}</Text>}
            </View>
          )}
        />
        {/* El costo de la línea lo calcula BACK (api.previewRecipeCost). */}
        <Text
          style={[
            styles.cost,
            conCosto && styles.costReady,
            costo === "sin precio" && styles.costMissing,
          ]}>
          {costo}
        </Text>
      </View>

      <Controller
        control={control}
        name={`items.${index}.unidad`}
        render={({ field }) => (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.units}
              keyboardShouldPersistTaps="handled">
              {unidades.map((u) => (
                <Chip
                  key={u}
                  label={UNIDAD_LABEL[u]}
                  selected={field.value === u}
                  onPress={() => field.onChange(u)}
                />
              ))}
            </ScrollView>
            {!!notaDeUnidad(field.value, piezasPorKg) && (
              <Text style={styles.note}>{notaDeUnidad(field.value, piezasPorKg)}</Text>
            )}
          </>
        )}
      />

      <Controller
        control={control}
        name={`items.${index}.paqueteCompleto`}
        render={({ field }) => (
          <View style={styles.switchRow}>
            <View style={styles.switchText}>
              <Text style={styles.switchLabel}>Cobrar el paquete completo</Text>
              <Text style={styles.note}>Actívalo si lo que sobra se desperdicia</Text>
            </View>
            <Switch
              value={field.value}
              onValueChange={field.onChange}
              trackColor={{ false: colors.chipInactive, true: colors.primary }}
              thumbColor={colors.white}
              accessibilityLabel={`Cobrar el paquete completo de ${nombre}`}
            />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 3,
  },
  header: { flexDirection: "row", alignItems: "center" },
  name: { flex: 1, fontSize: fontSize.label, fontWeight: "bold", color: colors.textPrimary },
  remove: { width: 32, height: 32, justifyContent: "center", alignItems: "center" },
  amountRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginTop: spacing.sm,
  },
  amountInput: {
    width: 110,
    color: colors.textPrimary,
    fontSize: fontSize.itemTitle,
    fontWeight: "bold",
    fontVariant: ["tabular-nums"],
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.chipInactive,
    borderRadius: radius.sm,
  },
  inputError: { borderColor: colors.danger },
  error: { fontSize: fontSize.caption, color: colors.danger, marginTop: spacing.xs },
  cost: {
    fontSize: fontSize.itemTitle,
    fontWeight: "bold",
    color: colors.textMuted,
    paddingTop: spacing.sm,
    fontVariant: ["tabular-nums"],
  },
  costReady: { color: colors.textPrimary },
  costMissing: { fontSize: fontSize.caption, color: colors.warning },
  units: { gap: spacing.xs, marginTop: spacing.sm },
  note: { fontSize: fontSize.caption, color: colors.textSecondary, marginTop: spacing.xs },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  switchText: { flex: 1 },
  switchLabel: { fontSize: fontSize.body, color: colors.textPrimary },
});
