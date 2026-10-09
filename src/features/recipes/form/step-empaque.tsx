import { Controller, useWatch, type Control } from "react-hook-form";
import { StyleSheet, View } from "react-native";

import { MoneyField } from "@/ui/money-field";
import { TextField } from "@/ui/text-field";

import type { RecipeForm } from "./schema";

interface Props {
  control: Control<RecipeForm>;
}

// Paso 3 de Nueva receta: empaque, gastos fijos y notas.
export function StepEmpaque({ control }: Props) {
  const venderPorPiezas = useWatch({ control, name: "venderPorPiezas" });

  return (
    <View>
      <Controller
        control={control}
        name="empaque"
        render={({ field, fieldState }) => (
          <MoneyField
            label={venderPorPiezas ? "Empaque de cada pieza" : "Empaque"}
            hint={
              venderPorPiezas
                ? "Cajita, bolsa, servilleta… Se cobra uno por cada pieza."
                : "Caja, base, bolsa, moño…"
            }
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="gastosFijos"
        render={({ field, fieldState }) => (
          <MoneyField
            label="Gastos fijos"
            hint="Luz, gas, agua y otros gastos que tienes al preparar esta receta."
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="notas"
        render={({ field, fieldState }) => (
          <TextField
            label="Notas (opcional)"
            placeholder="Ej. Hornear 40 min a 180 °C"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            multiline
            textAlignVertical="top"
            style={styles.notes}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  notes: { minHeight: 88 },
});
