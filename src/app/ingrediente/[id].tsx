import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api, queryKeys } from "@/api";
import type { UpdateIngredient } from "@/contract/ingredients";
import { EditIngredientForm } from "@/features/ingredients/edit-ingredient-form";
import { EmptyState } from "@/ui/empty-state";
import { PrimaryButton } from "@/ui/primary-button";
import { colors, fontSize, radius, spacing } from "@/ui/theme";
import { Toast } from "@/ui/toast";
import { WarningCard } from "@/ui/warning-card";

// Detalle de ingrediente (V7): datos, en qué recetas se usa, editar y eliminar.
export default function IngredienteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [editando, setEditando] = useState(false);

  const { data: ing, isPending } = useQuery({
    queryKey: queryKeys.ingredient(id),
    queryFn: () => api.getIngredient(id),
  });

  // Nombre y precio se ven en el catálogo, la lista de recetas y el precio de cada receta.
  const refrescarTodo = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.ingredients });
    queryClient.invalidateQueries({ queryKey: queryKeys.recipes });
    queryClient.invalidateQueries({ queryKey: ["pricing"] });
  };

  const actualizar = useMutation({
    mutationFn: (data: UpdateIngredient) => api.updateIngredient(id, data),
    onSuccess: () => {
      refrescarTodo();
      setEditando(false);
      Toast.show("Cambios guardados");
    },
    onError: (error) => Toast.show(error.message, "error"),
  });

  const eliminar = useMutation({
    mutationFn: () => api.deleteIngredient(id),
    onSuccess: () => {
      refrescarTodo();
      Toast.show("Ingrediente eliminado");
      router.back();
    },
    onError: (error) => Toast.show(error.message, "error"),
  });

  if (isPending) return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  if (!ing) {
    return (
      <>
        <Stack.Screen options={{ title: "Ingrediente" }} />
        <EmptyState title="No encontramos este ingrediente" message="Puede que se haya eliminado." />
      </>
    );
  }

  // Si cambia el precio, avisar cuántas recetas cambian antes de guardar.
  const confirmarCambios = (data: UpdateIngredient, cambioPrecio: boolean) => {
    const n = ing.usadoEn.length;
    if (n === 0 || !cambioPrecio) return actualizar.mutate(data);
    Alert.alert("¿Guardar cambios?", `Esto cambiará el costo de ${n} ${n === 1 ? "receta" : "recetas"}.`, [
      { text: "Cancelar", style: "cancel" },
      { text: "Guardar", onPress: () => actualizar.mutate(data) },
    ]);
  };

  const confirmarEliminar = () => {
    if (ing.usadoEn.length > 0) {
      Alert.alert(
        "No se puede eliminar",
        `Este ingrediente se usa en ${ing.usadoEn.length} ${ing.usadoEn.length === 1 ? "receta" : "recetas"}. Quítalo de ellas primero.`,
      );
      return;
    }
    Alert.alert("¿Eliminar ingrediente?", `«${ing.nombre}» se borrará de tus ingredientes.`, [
      { text: "Cancelar", style: "cancel" },
      { text: "Eliminar", style: "destructive", onPress: () => eliminar.mutate() },
    ]);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: ing.nombre }} />
      <KeyboardAwareScrollView
        bottomOffset={spacing.lg}
        contentContainerStyle={[styles.content, { paddingBottom: spacing.xl + insets.bottom }]}
        keyboardShouldPersistTaps="handled">
        {!ing.precioPaquete && (
          <WarningCard
            title="Este ingrediente no tiene precio"
            message="Las recetas que lo usan tienen el costo incompleto."
          />
        )}

        <View style={styles.card}>
          <Fila label="Paquete" value={ing.presentacion} />
          <Fila label="Precio del paquete" value={ing.precioPaquete?.display ?? "Sin precio"} />
          {!!ing.costoUnitario && <Fila label="Costo por unidad" value={ing.costoUnitario} />}
          {!!ing.notaPieza && <Text style={styles.note}>{ing.notaPieza}</Text>}
        </View>

        {editando ? (
          <EditIngredientForm
            ingrediente={ing}
            guardando={actualizar.isPending}
            onCancel={() => setEditando(false)}
            onSave={confirmarCambios}
          />
        ) : (
          <PrimaryButton
            label={ing.precioPaquete ? "Editar" : "Agregar precio"}
            onPress={() => setEditando(true)}
            style={styles.button}
          />
        )}

        <Text style={styles.sectionTitle}>Usado en</Text>
        {ing.usadoEn.length === 0 ? (
          <Text style={styles.muted}>Todavía no lo usa ninguna receta.</Text>
        ) : (
          <View style={styles.card}>
            {ing.usadoEn.map((r) => (
              <Text
                key={r.id}
                style={styles.recipeLink}
                onPress={() => router.push({ pathname: "/receta/[id]", params: { id: r.id } })}>
                {r.nombre}
              </Text>
            ))}
          </View>
        )}

        <PrimaryButton
          label="Eliminar ingrediente"
          variant="secondary"
          onPress={confirmarEliminar}
          style={styles.deleteButton}
        />
      </KeyboardAwareScrollView>
    </View>
  );
}

function Fila({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loading: { flex: 1 },
  content: { padding: spacing.lg },
  card: {
    marginTop: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.07,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: spacing.xs },
  label: { fontSize: fontSize.body, color: colors.textSecondary },
  value: { fontSize: fontSize.body, fontWeight: "bold", color: colors.textPrimary, fontVariant: ["tabular-nums"] },
  note: { fontSize: fontSize.caption, color: colors.textSecondary, marginTop: spacing.sm },
  button: { marginTop: spacing.lg },
  sectionTitle: {
    fontSize: fontSize.label,
    fontWeight: "bold",
    color: colors.textPrimary,
    marginTop: spacing.xl,
  },
  muted: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.sm },
  recipeLink: {
    fontSize: fontSize.body,
    fontWeight: "600",
    color: colors.primary,
    paddingVertical: spacing.sm,
  },
  deleteButton: { marginTop: spacing.xxl },
});
