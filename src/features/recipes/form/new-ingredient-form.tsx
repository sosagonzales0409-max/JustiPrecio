import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { api, queryKeys } from "@/api";
import {
  newIngredientSchema,
  UNIDAD_LABEL,
  UNIDADES_COMPRA,
  type IngredientListItem,
  type NewIngredient,
  type SuggestedIngredient,
  type Unidad,
} from "@/contract/ingredients";
import { Chip } from "@/ui/chip";
import { FieldLabel } from "@/ui/field-label";
import { PrimaryButton } from "@/ui/primary-button";
import { normalizeSearch } from "@/ui/search";
import { TextField } from "@/ui/text-field";
import { colors, fontSize, radius, spacing } from "@/ui/theme";
import { WarningCard } from "@/ui/warning-card";

interface Props {
  sugeridos: SuggestedIngredient[];
  guardando: boolean;
  onUsarExistente: (ingrediente: IngredientListItem) => void;
  // unidadUso: con qué unidad arranca la línea de receta (la del sugerido, si se usó uno)
  onSave: (ingredient: NewIngredient, unidadUso?: Unidad) => void;
}

const MAX_AUTOCOMPLETAR = 3;

// "Nuevo ingrediente": crea un ingrediente con lo indispensable (D22).
// Un sugerido (de la fila de arriba, al autocompletar o al escribir su nombre
// completo) llena sus datos. No deja crear uno que ya existe.
export function NewIngredientForm({ sugeridos, guardando, onUsarExistente, onSave }: Props) {
  const [aplicado, setAplicado] = useState<SuggestedIngredient | null>(null);
  // id del ingrediente parecido al que se respondió "No, es otro"
  const [parecidoDescartado, setParecidoDescartado] = useState<string | null>(null);

  const { control, handleSubmit, setError, setValue } = useForm<NewIngredient>({
    resolver: zodResolver(newIngredientSchema),
    defaultValues: {
      nombre: "",
      presentacionCantidad: "",
      presentacionUnidad: "g",
      precio: "",
      piezasPorKg: null,
    },
    mode: "onTouched",
  });

  const nombre = useWatch({ control, name: "nombre" });
  const unidadCompra = useWatch({ control, name: "presentacionUnidad" });

  // Sugeridos cuyo nombre coincide con lo escrito ("hue" → Huevo).
  const query = normalizeSearch(nombre);
  const coincidencias =
    query.length < 2
      ? []
      : sugeridos
          .filter((s) => s !== aplicado && normalizeSearch(s.nombre).includes(query))
          .slice(0, MAX_AUTOCOMPLETAR);

  // BACK dice si ya existe un ingrediente igual o parecido (regla en core/nombres).
  const { data: existente } = useQuery({
    queryKey: queryKeys.ingredientMatch(normalizeSearch(nombre)),
    queryFn: () => api.findIngredientMatch(nombre),
  });
  const exacto = existente?.exacto ?? null;
  const parecido =
    existente?.parecido && existente.parecido.id !== parecidoDescartado ? existente.parecido : null;

  // Toma unidad de compra y piezas por kilo del sugerido (no toca el nombre).
  const aplicarDatos = (s: SuggestedIngredient) => {
    const opciones = { shouldValidate: true, shouldDirty: true };
    setValue("presentacionUnidad", s.unidadCompra, opciones);
    setValue("piezasPorKg", s.piezasPorKg, opciones);
    setAplicado(s);
  };

  const usarSugerido = (s: SuggestedIngredient) => {
    setValue("nombre", s.nombre, { shouldValidate: true, shouldDirty: true });
    aplicarDatos(s);
  };

  const cambiarNombre = (texto: string, onChange: (v: string) => void) => {
    onChange(texto);
    // Nombre completo de un sugerido ("huevo"): se autocompleta solo.
    const completo = sugeridos.find((s) => normalizeSearch(s.nombre) === normalizeSearch(texto));
    if (completo) {
      if (completo !== aplicado) aplicarDatos(completo);
      return;
    }
    // "Huevo rojo" conserva los datos de Huevo; "Avena" ya no.
    if (aplicado && !normalizeSearch(texto).includes(normalizeSearch(aplicado.nombre))) {
      setAplicado(null);
      setValue("piezasPorKg", null);
    }
  };

  const guardarYUsar = handleSubmit((data) => {
    if (exacto) {
      setError("nombre", { message: "Ya tienes este ingrediente: toca «Usar ese»" });
      return;
    }
    if (data.precio === "") {
      setError("precio", { message: "Escribe el precio del paquete" });
      return;
    }
    onSave(data, aplicado?.unidadHabitual);
  });

  // Las piezas por kilo solo aplican a lo comprado por peso.
  const usaPiezasPorKg =
    !!aplicado?.piezasPorKg && (unidadCompra === "g" || unidadCompra === "kg");

  return (
    <View>
      <FieldLabel text="Sugeridos" />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.suggested}
        keyboardShouldPersistTaps="handled">
        {sugeridos.map((s) => (
          <Chip
            key={s.nombre}
            label={s.nombre}
            selected={aplicado === s}
            onPress={() => usarSugerido(s)}
          />
        ))}
      </ScrollView>

      <Controller
        control={control}
        name="nombre"
        render={({ field, fieldState }) => (
          <TextField
            label="Nombre"
            placeholder="Ej. Chocolate semiamargo"
            value={field.value}
            onChangeText={(texto) => cambiarNombre(texto, field.onChange)}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            autoCapitalize="sentences"
          />
        )}
      />

      {exacto ? (
        <WarningCard
          title={`Ya tienes «${exacto.nombre}» en tus ingredientes`}
          message="No se puede crear dos veces. Úsalo en esta receta."
          actions={[{ label: "Usar ese", primary: true, onPress: () => onUsarExistente(exacto) }]}
        />
      ) : (
        !!parecido && (
          <WarningCard
            title="¿Es el mismo ingrediente?"
            message={`Ya tienes «${parecido.nombre}».`}
            actions={[
              { label: "Sí, usar ese", primary: true, onPress: () => onUsarExistente(parecido) },
              { label: "No, es otro", onPress: () => setParecidoDescartado(parecido.id) },
            ]}
          />
        )
      )}

      {coincidencias.length > 0 && (
        <View style={styles.autocomplete}>
          <Text style={styles.autocompleteLabel}>Autocompletar:</Text>
          {coincidencias.map((s) => (
            <Chip key={s.nombre} label={s.nombre} selected={false} onPress={() => usarSugerido(s)} />
          ))}
        </View>
      )}

      <FieldLabel text="Contenido del paquete" />
      <Controller
        control={control}
        name="presentacionCantidad"
        render={({ field, fieldState }) => (
          <>
            <TextInput
              value={field.value}
              onChangeText={(text) => field.onChange(text.replace(",", "."))}
              onBlur={field.onBlur}
              placeholder="Ej. 1"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
              accessibilityLabel="Cantidad que trae el paquete"
              style={[styles.input, styles.amount, !!fieldState.error && styles.inputError]}
            />
            {!!fieldState.error && <Text style={styles.error}>{fieldState.error.message}</Text>}
          </>
        )}
      />
      <Controller
        control={control}
        name="presentacionUnidad"
        render={({ field }) => (
          <View style={styles.units}>
            {UNIDADES_COMPRA.map((u) => (
              <Chip
                key={u}
                label={UNIDAD_LABEL[u]}
                selected={field.value === u}
                onPress={() => field.onChange(u)}
              />
            ))}
          </View>
        )}
      />
      {usaPiezasPorKg && (
        <Text style={styles.note}>
          ≈{aplicado.piezasPorKg} piezas por kilo (estimado): podrás usarlo por pieza en tus recetas.
        </Text>
      )}

      <FieldLabel text="Precio del paquete" />
      <Controller
        control={control}
        name="precio"
        render={({ field, fieldState }) => (
          <>
            <View style={[styles.input, styles.priceBox, !!fieldState.error && styles.inputError]}>
              <Text style={styles.currency}>$</Text>
              <TextInput
                value={field.value}
                onChangeText={(text) => field.onChange(text.replace(",", "."))}
                onBlur={field.onBlur}
                placeholder="0.00"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                accessibilityLabel="Precio del paquete"
                style={styles.priceInput}
              />
            </View>
            {!!fieldState.error && <Text style={styles.error}>{fieldState.error.message}</Text>}
          </>
        )}
      />

      <View style={styles.actions}>
        <PrimaryButton
          label={guardando ? "Guardando…" : "Guardar y usar"}
          onPress={() => !guardando && guardarYUsar()}
          style={styles.flex}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  suggested: { gap: spacing.xs },
  autocomplete: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  autocompleteLabel: { fontSize: fontSize.caption, color: colors.textSecondary },
  input: {
    color: colors.textPrimary,
    fontSize: fontSize.body,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.chipInactive,
    borderRadius: radius.sm,
  },
  amount: { width: 140, fontSize: fontSize.itemTitle, fontWeight: "bold" },
  inputError: { borderColor: colors.danger },
  error: { fontSize: fontSize.caption, color: colors.danger, marginTop: spacing.xs },
  units: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginTop: spacing.sm },
  note: { fontSize: fontSize.caption, color: colors.textSecondary, marginTop: spacing.sm },
  priceBox: { flexDirection: "row", alignItems: "center", width: 180, paddingVertical: 0 },
  currency: { fontSize: fontSize.itemTitle, fontWeight: "bold", color: colors.textSecondary },
  priceInput: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: fontSize.itemTitle,
    fontWeight: "bold",
    fontVariant: ["tabular-nums"],
    paddingVertical: spacing.sm,
    marginLeft: spacing.xs,
  },
  actions: { flexDirection: "row", gap: spacing.md, marginTop: spacing.xl },
  flex: { flex: 1 },
});
