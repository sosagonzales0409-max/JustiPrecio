import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";

import { api, queryKeys } from "@/api";
import { FREE_RECIPE_LIMIT } from "@/contract/recipes";
import { bienvenidaVista } from "@/features/bienvenida/marca";
import { RecipeCard } from "@/features/recipes/recipe-card";
import { showRecipeLimit } from "@/features/suscripcion/paywall";
import { usePro } from "@/features/suscripcion/use-pro";
import { EmptyState } from "@/ui/empty-state";
import { IconPlus, IconRecipes } from "@/ui/icons";
import { PrimaryButton } from "@/ui/primary-button";
import { filterBySearch } from "@/ui/search";
import { SearchInput } from "@/ui/search-input";
import { colors, fontSize, spacing } from "@/ui/theme";
import { WarningCard } from "@/ui/warning-card";

const nuevaReceta = () => router.push("/receta/nueva");
const verResultado = (id: string) => router.push({ pathname: "/receta/[id]", params: { id } });

export default function RecetasScreen() {
  const [search, setSearch] = useState("");
  const { isPro } = usePro();

  // Primera vez que se abre la app: la bienvenida encima de Recetas.
  useEffect(() => {
    if (!bienvenidaVista()) router.push("/bienvenida");
  }, []);
  // Se vuelve a pedir sola cuando otra pantalla guarda algo (invalidateQueries).
  const {
    data: recipes,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: queryKeys.recipes,
    queryFn: () => api.listRecipes(),
  });

  if (isPending) {
    return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  }

  if (isError) {
    return (
      <EmptyState
        title="No pudimos cargar tus recetas"
        action={<PrimaryButton label="Reintentar" onPress={() => refetch()} />}
      />
    );
  }

  if (recipes.length === 0) {
    return (
      <EmptyState
        icon={<IconRecipes size={48} color={colors.textMuted} />}
        title="Aún no tienes recetas"
        message="Agrega tu primera receta y te diremos cuánto cobrar."
        action={
          <PrimaryButton
            label="Crear mi primera receta"
            icon={<IconPlus color={colors.white} />}
            onPress={nuevaReceta}
          />
        }
      />
    );
  }

  const visible = filterBySearch(recipes, search, (r) => r.nombre);

  // Sin Pro, el límite se avisa antes de llenar el formulario (BACK también lo revisa).
  const crearReceta = () => {
    if (!isPro && recipes.length >= FREE_RECIPE_LIMIT) showRecipeLimit(nuevaReceta);
    else nuevaReceta();
  };

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <AvisoRespaldo />
        <SearchInput value={search} onChangeText={setSearch} placeholder="Buscar receta" />
        <PrimaryButton
          label="Nueva receta"
          icon={<IconPlus color={colors.white} />}
          onPress={crearReceta}
          style={styles.newButton}
        />
      </View>

      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <RecipeCard recipe={item} onPress={() => verResultado(item.id)} />}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.noResults}>No hay recetas con «{search.trim()}»</Text>}
      />
    </View>
  );
}

// Recordatorio de respaldo (D56): BACK decide cuándo mostrarlo.
function AvisoRespaldo() {
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: queryKeys.backup, queryFn: () => api.getBackupStatus() });
  const posponer = useMutation({
    mutationFn: () => api.postponeBackupReminder(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.backup }),
  });
  if (!data?.recordar) return null;

  return (
    <View style={styles.aviso}>
      <WarningCard
        title="Respalda tus recetas"
        message="Si cambias de teléfono, podrías perderlas."
        actions={[
          { label: "Respaldar", primary: true, onPress: () => router.push("/ajustes") },
          { label: "Ahora no", onPress: () => posponer.mutate() },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  aviso: { marginBottom: spacing.md },
  container: { flex: 1 },
  loading: { flex: 1 },
  top: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  newButton: { marginTop: spacing.md },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  noResults: {
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: spacing.xl,
  },
});
