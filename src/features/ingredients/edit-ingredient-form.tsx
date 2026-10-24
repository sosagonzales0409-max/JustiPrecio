import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { StyleSheet, Text, TextInput, View } from "react-native";

import {
  UNIDAD_LABEL,
  updatePriceSchema,
  type IngredientDetail,
  type UpdatePrice,
} from "@/contract/ingredients";
import { Chip } from "@/ui/chip";
import { FieldLabel } from "@/ui/field-label";
import { MoneyField } from "@/ui/money-field";
import { PrimaryButton } from "@/ui/primary-button";
import { colors, fontSize, radius, spacing } from "@/ui/theme";

interface Props {
  ingrediente: IngredientDetail;
  guardando: boolean;
  onCancel: () => void;
  onSave: (data: UpdatePrice) => void;
}

// "Actualizar precio" (V7): nuevo precio y, si cambió, la presentación.
export function UpdatePriceForm({ ingrediente, guardando, onCancel, onSave }: Props) {
  const { control, handleSubmit } = useForm<UpdatePrice>({
    resolver: zodResolver(updatePriceSchema),
    defaultValues: {
      presentacionCantidad: ingrediente.presentacionCantidad,
      presentacionUnidad: ingrediente.unidadCompra,
      precio: ingrediente.precio ?? "",
    },
    mode: "onTouched",
  });

  return (
    <View style={styles.card}>
      <FieldLabel text="Contenido del paquete" />
      <Controller
        control={control}
        name="presentacionCantidad"
        render={({ field, fieldState }) => (
          <>
            <TextInput
              value={field.value}
              onChangeText={(t) => field.onChange(t.replace(",", "."))}
              onBlur={field.onBlur}
              keyboardType="decimal-pad"
              accessibilityLabel="Cantidad que trae el paquete"
              style={[styles.input, !!fieldState.error && styles.inputError]}
            />
            {!!fieldState.error && <Text style={styles.error}>{fieldState.error.message}</Text>}
          </>
        )}
      />
      <Controller
        control={control}
        name="presentacionUnidad"
        render={({ field }) => (
          // Solo unidades del mismo tipo: cambiar kg por L rompería las recetas.
          <View style={styles.units}>
            {ingrediente.unidadesCompraPermitidas.map((u) => (
              <Chip key={u} label={UNIDAD_LABEL[u]} selected={field.value === u} onPress={() => field.onChange(u)} />
            ))}
          </View>
        )}
      />

      <Controller
        control={control}
        name="precio"
        render={({ field, fieldState }) => (
          <MoneyField
            label="Precio del paquete"
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
          />
        )}
      />

      <View style={styles.actions}>
        <PrimaryButton label="Cancelar" variant="secondary" onPress={onCancel} style={styles.flex} />
        <PrimaryButton
          label={guardando ? "Guardando…" : "Guardar"}
          onPress={handleSubmit((data) => !guardando && onSave(data))}
          style={styles.flex}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: spacing.lg,
    padding: spacing.lg,
    paddingTop: 0,
    backgroundColor: colors.card,
    borderRadius: radius.md,
  },
  input: {
    width: 140,
    color: colors.textPrimary,
    fontSize: fontSize.itemTitle,
    fontWeight: "bold",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.chipInactive,
    borderRadius: radius.sm,
  },
  inputError: { borderColor: colors.danger },
  error: { fontSize: fontSize.caption, color: colors.danger, marginTop: spacing.xs },
  units: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginTop: spacing.sm },
  actions: { flexDirection: "row", gap: spacing.md, marginTop: spacing.xl },
  flex: { flex: 1 },
});
