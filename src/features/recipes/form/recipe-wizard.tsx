import { zodResolver } from "@hookform/resolvers/zod";
import { router, Stack, useNavigation } from "expo-router";
import { usePreventRemove } from "expo-router/react-navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PrimaryButton } from "@/ui/primary-button";
import { colors, fontSize, spacing } from "@/ui/theme";

import { recipeFormSchema, type RecipeForm } from "./schema";
import { StepDatos } from "./step-datos";
import { StepEmpaque } from "./step-empaque";
import { StepIngredientes } from "./step-ingredientes";

type Paso = 1 | 2 | 3;

interface Props {
  titulo: string; // título del paso 1: "Nueva receta" / "Editar receta"
  defaultValues: RecipeForm;
  textoGuardar: string; // "Guardar y ver precio" / "Guardar cambios"
  guardando: boolean;
  guardado: boolean; // ya se guardó: salir sin preguntar "¿Descartar cambios?"
  onSave: (form: RecipeForm) => void;
}

// Formulario de receta en 3 pasos (V3). Lo usan Nueva receta y Editar receta;
// cada pantalla decide qué hacer al guardar.
export function RecipeWizard({ titulo, defaultValues, textoGuardar, guardando, guardado, onSave }: Props) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [paso, setPaso] = useState<Paso>(1);

  const { control, trigger, formState, setValue, handleSubmit } = useForm<RecipeForm>({
    resolver: zodResolver(recipeFormSchema),
    defaultValues,
    mode: "onTouched",
  });

  const titulos: Record<Paso, string> = { 1: titulo, 2: "Ingredientes", 3: "Empaque y gastos" };

  // Atrás (botón del encabezado o de Android) regresa un paso; en el paso 1,
  // si hay cambios, pregunta antes de salir.
  usePreventRemove(!guardado && (paso > 1 || formState.isDirty), ({ data }) => {
    if (paso > 1) {
      setPaso((p) => (p - 1) as Paso);
      return;
    }
    Alert.alert("¿Descartar cambios?", "Perderás lo que llevas de esta receta.", [
      { text: "Seguir editando", style: "cancel" },
      { text: "Descartar", style: "destructive", onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  const siguiente = async () => {
    // Valida solo los campos del paso actual antes de avanzar.
    const campos = paso === 1 ? (["nombre", "piezas"] as const) : (["items"] as const);
    if (await trigger(campos)) setPaso((p) => (p + 1) as Paso);
  };

  const guardar = handleSubmit(onSave);

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: titulos[paso],
          headerRight: () => <Text style={styles.stepCounter}>{paso}/3</Text>,
        }}
      />

      {/* Se desplaza solo para que el campo enfocado quede arriba del teclado. */}
      <KeyboardAwareScrollView
        bottomOffset={spacing.lg}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        {paso === 1 && <StepDatos control={control} setValue={setValue} />}
        {paso === 2 && <StepIngredientes control={control} />}
        {paso === 3 && <StepEmpaque control={control} />}
      </KeyboardAwareScrollView>

      <View style={[styles.footer, { paddingBottom: spacing.md + insets.bottom }]}>
        {paso === 1 ? (
          <>
            <PrimaryButton label="Siguiente" onPress={siguiente} />
            <Pressable onPress={() => router.back()} hitSlop={8} style={styles.textButton}>
              <Text style={styles.textButtonLabel}>Cancelar</Text>
            </Pressable>
          </>
        ) : (
          <View style={styles.row}>
            <PrimaryButton
              label="Atrás"
              variant="secondary"
              onPress={() => setPaso((p) => (p - 1) as Paso)}
              style={styles.flex}
            />
            <PrimaryButton
              label={paso !== 3 ? "Siguiente" : guardando ? "Guardando…" : textoGuardar}
              onPress={paso !== 3 ? siguiente : () => !guardando && guardar()}
              style={styles.flex}
            />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.lg, paddingTop: 0, flexGrow: 1 },
  stepCounter: {
    fontSize: fontSize.body,
    fontWeight: "bold",
    color: colors.white, // sobre el encabezado azul
    marginRight: spacing.sm,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  row: { flexDirection: "row", gap: spacing.md },
  flex: { flex: 1 },
  textButton: { alignSelf: "center", paddingVertical: spacing.md },
  textButtonLabel: { fontSize: fontSize.label, fontWeight: "bold", color: colors.primary },
});
