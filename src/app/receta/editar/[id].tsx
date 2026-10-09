import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet } from "react-native";

import { api, queryKeys } from "@/api";
import { recipeDraftSchema } from "@/contract/recipes";
import { RecipeWizard } from "@/features/recipes/form/recipe-wizard";
import type { RecipeForm } from "@/features/recipes/form/schema";
import { EmptyState } from "@/ui/empty-state";
import { colors } from "@/ui/theme";
import { Toast } from "@/ui/toast";

// Editar receta: el mismo formulario de 3 pasos, precargado con la receta.
export default function EditarRecetaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [guardado, setGuardado] = useState(false);

  const { data: receta, isPending } = useQuery({
    queryKey: queryKeys.recipe(id),
    queryFn: () => api.getRecipe(id),
  });

  const guardar = useMutation({
    mutationFn: (form: RecipeForm) => api.updateRecipe(id, recipeDraftSchema.parse(form)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.recipes }); // lista y esta receta
      queryClient.invalidateQueries({ queryKey: queryKeys.pricing(id) }); // su Resultado
      queryClient.invalidateQueries({ queryKey: queryKeys.ingredients }); // "usado en N recetas"
      Toast.show("Cambios guardados");
      setGuardado(true);
    },
    onError: () => Toast.show("No se pudieron guardar los cambios", "error"),
  });

  // Ya guardada: regresa a Resultado (ya sin la pregunta de descartar cambios).
  useEffect(() => {
    if (guardado) router.back();
  }, [guardado]);

  if (isPending) return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  if (!receta) {
    return (
      <>
        <Stack.Screen options={{ title: "Editar receta" }} />
        <EmptyState title="No encontramos esta receta" message="Puede que se haya eliminado." />
      </>
    );
  }

  return (
    <RecipeWizard
      titulo="Editar receta"
      defaultValues={receta}
      textoGuardar="Guardar cambios"
      guardando={guardar.isPending}
      guardado={guardado}
      onSave={(form) => guardar.mutate(form)}
    />
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1 },
});
