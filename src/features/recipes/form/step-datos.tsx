import { Controller, useWatch, type Control, type UseFormSetValue } from "react-hook-form";
import { StyleSheet, Switch, Text, View } from "react-native";

import { FieldLabel } from "@/ui/field-label";
import { NumericStepper } from "@/ui/numeric-stepper";
import { TextField } from "@/ui/text-field";
import { colors, fontSize, spacing } from "@/ui/theme";

import type { RecipeForm } from "./schema";

interface Props {
  control: Control<RecipeForm>;
  setValue: UseFormSetValue<RecipeForm>;
}

// Paso 1 de Nueva receta: nombre y cómo se vende (entero o por piezas).
export function StepDatos({ control, setValue }: Props) {
  const venderPorPiezas = useWatch({ control, name: "venderPorPiezas" });

  return (
    <View>
      <Controller
        control={control}
        name="nombre"
        render={({ field, fieldState }) => (
          <TextField
            label="Nombre"
            placeholder="Ej. Pastel de chocolate"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            autoCapitalize="sentences"
            returnKeyType="done"
          />
        )}
      />

      <Controller
        control={control}
        name="venderPorPiezas"
        render={({ field }) => (
          <View style={styles.switchRow}>
            <View style={styles.switchText}>
              <Text style={styles.switchLabel}>Vender por piezas</Text>
              <Text style={styles.hint}>Actívalo si lo vendes en rebanadas, porciones o piezas</Text>
            </View>
            <Switch
              value={field.value}
              onValueChange={(activo) => {
                field.onChange(activo);
                // Entero = 1 pieza; por piezas empieza en 2.
                setValue("piezas", activo ? 2 : 1, { shouldValidate: true, shouldDirty: true });
              }}
              trackColor={{ false: colors.chipInactive, true: colors.primary }}
              thumbColor={colors.white}
              accessibilityLabel="Vender por piezas"
            />
          </View>
        )}
      />

      {venderPorPiezas && (
        <>
          <FieldLabel text="¿En cuántas piezas lo vendes?" />
          <Controller
            control={control}
            name="piezas"
            render={({ field, fieldState }) => (
              <>
                <NumericStepper
                  value={field.value}
                  onChange={field.onChange}
                  min={2}
                  max={999}
                  accessibilityLabel="Piezas en que se vende"
                />
                {!!fieldState.error && <Text style={styles.error}>{fieldState.error.message}</Text>}
              </>
            )}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  switchRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.xl },
  switchText: { flex: 1 },
  switchLabel: { fontSize: fontSize.label, color: colors.textPrimary },
  hint: { fontSize: fontSize.caption, color: colors.textSecondary, marginTop: 2 },
  error: { fontSize: fontSize.caption, color: colors.danger, marginTop: spacing.xs },
});
