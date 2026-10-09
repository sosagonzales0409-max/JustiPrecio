import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useFieldArray, useFormState, useWatch, type Control } from "react-hook-form";
import { StyleSheet, Text, View } from "react-native";

import { api, queryKeys } from "@/api";
import type { RecipeItem } from "@/contract/recipes";
import { PrimaryButton } from "@/ui/primary-button";
import { colors, fontSize, spacing } from "@/ui/theme";
import { Toast } from "@/ui/toast";
import { useDebouncedValue } from "@/ui/use-debounced-value";
import { WarningCard } from "@/ui/warning-card";

import { IngredientLine } from "./ingredient-line";
import { IngredientPicker } from "./ingredient-picker";
import type { RecipeForm } from "./schema";

interface Props {
  control: Control<RecipeForm>;
}

// Paso 2 de Nueva receta: lista de ingredientes con su cantidad y unidad.
export function StepIngredientes({ control }: Props) {
  // El modo se guarda aparte de `visible` para que no cambie mientras el modal se cierra.
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerMode, setPickerMode] = useState<"lista" | "crear">("lista");
  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const { errors } = useFormState({ control, name: "items" });
  const listError = errors.items?.message ?? errors.items?.root?.message;

  // Costos en vivo: solo lo que BACK necesita de cada línea, y con debounce.
  // Se compara como texto (JSON): un arreglo nuevo en cada render reiniciaría el debounce sin fin.
  const items = useWatch({ control, name: "items" });
  const itemsJson = JSON.stringify(
    items.map(({ ingredienteId, cantidad, unidad, paqueteCompleto }) => ({
      ingredienteId,
      cantidad,
      unidad,
      paqueteCompleto,
    })),
  );
  const debouncedJson = useDebouncedValue(itemsJson);
  const paraCostear = useMemo(() => JSON.parse(debouncedJson) as RecipeItem[], [debouncedJson]);
  const { data: costos } = useQuery({
    queryKey: queryKeys.recipeCost(paraCostear),
    queryFn: () => api.previewRecipeCost(paraCostear),
    enabled: paraCostear.length > 0,
    placeholderData: keepPreviousData, // mientras llega el nuevo, se ve el anterior
  });
  // Si se agregó o quitó una línea y aún no llega la respuesta, no se mezclan costos.
  const alDia = costos?.costos.length === fields.length;

  const textoCosto = (index: number) => {
    if (!alDia) return "—";
    const c = costos.costos[index];
    if (c) return c.display;
    return costos.faltantes.includes(fields[index].nombre) ? "sin precio" : "—";
  };

  const openPicker = (mode: "lista" | "crear") => {
    setPickerMode(mode);
    setPickerVisible(true);
  };

  return (
    <View>
      <View style={styles.actions}>
        <PrimaryButton
          label="Crear ingrediente"
          variant="secondary"
          onPress={() => openPicker("crear")}
          style={styles.action}
        />
        <PrimaryButton
          label="Agregar ingrediente"
          onPress={() => openPicker("lista")}
          style={styles.action}
        />
      </View>

      {fields.map((field, index) => (
        // field.id lo genera useFieldArray: key estable aunque se borren líneas
        <IngredientLine
          key={field.id}
          control={control}
          index={index}
          nombre={field.nombre}
          unidades={field.unidades}
          piezasPorKg={field.piezasPorKg}
          costo={textoCosto(index)}
          onRemove={() => remove(index)}
        />
      ))}

      {fields.length === 0 && (
        <Text style={styles.empty}>Agrega los ingredientes que usa esta receta.</Text>
      )}
      {!!listError && <Text style={styles.error}>{listError}</Text>}

      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>Costo de ingredientes</Text>
        <Text style={[styles.summaryValue, alDia && styles.summaryReady]}>
          {alDia ? costos.costoIngredientes.display : "—"}
        </Text>
      </View>
      {alDia && costos.faltantes.length > 0 && (
        <WarningCard
          title={`Costo incompleto: falta el precio de ${costos.faltantes.join(", ")}`}
          message="Puedes capturarlo después en Ingredientes."
        />
      )}

      <IngredientPicker
        visible={pickerVisible}
        mode={pickerMode}
        yaAgregados={fields.map((f) => f.ingredienteId)}
        onClose={() => setPickerVisible(false)}
        onSelect={(ingredient) => {
          // Un ingrediente solo va una vez (por si llega con "Usar ese" al crear).
          if (fields.some((f) => f.ingredienteId === ingredient.id)) {
            Toast.show(`«${ingredient.nombre}» ya está en la receta`, "info");
            return;
          }
          append({
            ingredienteId: ingredient.id,
            nombre: ingredient.nombre,
            cantidad: "",
            unidad: ingredient.unidad,
            paqueteCompleto: false,
            unidades: ingredient.unidades,
            piezasPorKg: ingredient.piezasPorKg,
          });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", gap: spacing.md, marginTop: spacing.md },
  action: { flex: 1, paddingHorizontal: spacing.sm },
  empty: {
    fontSize: fontSize.body,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: spacing.xl,
  },
  error: {
    fontSize: fontSize.caption,
    color: colors.danger,
    textAlign: "center",
    marginTop: spacing.sm,
  },
  summary: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.chipInactive,
  },
  summaryLabel: { fontSize: fontSize.label, color: colors.textPrimary },
  summaryValue: {
    fontSize: fontSize.itemTitle,
    fontWeight: "bold",
    color: colors.textMuted,
    fontVariant: ["tabular-nums"],
  },
  summaryReady: { color: colors.textPrimary },
});
