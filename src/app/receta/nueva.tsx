import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet } from "react-native";

import { api, queryKeys } from "@/api";
import { recipeDraftSchema, RecipeLimitError } from "@/contract/recipes";
import { RecipeWizard } from "@/features/recipes/form/recipe-wizard";
import type { RecipeForm } from "@/features/recipes/form/schema";
import { showRecipeLimit } from "@/features/suscripcion/paywall";
import { colors } from "@/ui/theme";
import { Toast } from "@/ui/toast";

// gastosFijos se reemplaza por el de Ajustes.
const RECETA_VACIA: RecipeForm = {
  nombre: "",
  venderPorPiezas: false,
  piezas: 1,
  items: [],
  empaque: "",
  gastosFijos: "",
  notas: "",
};

export default function NuevaRecetaScreen() {
  const queryClient = useQueryClient();
  // id de la receta ya guardada: apaga "¿Descartar cambios?" y dispara la navegación.
  const [guardadaId, setGuardadaId] = useState<string | null>(null);

  const guardar = useMutation({
    // El contrato solo lleva lo que BACK necesita: parse quita nombre/unidades de cada línea.
    mutationFn: (form: RecipeForm) => api.saveRecipe(recipeDraftSchema.parse(form)),
    onSuccess: ({ id }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.recipes });
      queryClient.invalidateQueries({ queryKey: queryKeys.ingredients }); // "usado en N recetas"
      Toast.show("Receta guardada");
      setGuardadaId(id);
    },
    onError: (error, form) => {
      // El formulario sigue lleno: si se hace Pro, se guarda tal cual.
      if (error instanceof RecipeLimitError) showRecipeLimit(() => guardar.mutate(form));
      else Toast.show("No se pudo guardar la receta", "error");
    },
  });

  // Ya guardada: Resultado REEMPLAZA a este formulario, así "atrás" regresa a Home.
  // Va en un efecto para que primero se apague usePreventRemove (siguiente render).
  useEffect(() => {
    if (guardadaId) router.replace({ pathname: "/receta/[id]", params: { id: guardadaId } });
  }, [guardadaId]);

  // El gasto fijo por defecto viene de Ajustes; el formulario espera a tenerlo.
  const { data: ajustes } = useQuery({ queryKey: queryKeys.settings, queryFn: () => api.getSettings() });
  if (!ajustes) return <ActivityIndicator style={styles.loading} color={colors.primary} />;

  return (
    <RecipeWizard
      titulo="Nueva receta"
      defaultValues={{ ...RECETA_VACIA, gastosFijos: ajustes.gastosFijos }}
      textoGuardar="Guardar y ver precio"
      guardando={guardar.isPending}
      guardado={!!guardadaId}
      onSave={(form) => guardar.mutate(form)}
    />
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1 },
});
