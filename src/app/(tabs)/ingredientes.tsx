import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";

import { api, queryKeys } from "@/api";
import { IngredientCard } from "@/features/ingredients/ingredient-card";
import { IngredientPicker } from "@/features/recipes/form/ingredient-picker";
import { EmptyState } from "@/ui/empty-state";
import { IconIngredients, IconPlus } from "@/ui/icons";
import { PrimaryButton } from "@/ui/primary-button";
import { filterBySearch } from "@/ui/search";
import { SearchInput } from "@/ui/search-input";
import { colors, fontSize, spacing } from "@/ui/theme";
import { Toast } from "@/ui/toast";

const verDetalle = (id: string) => router.push({ pathname: "/ingrediente/[id]", params: { id } });

// Ingredientes (V6): catálogo con buscador.
export default function IngredientesScreen() {
  const [search, setSearch] = useState("");
  const [creando, setCreando] = useState(false);

  const {
    data: ingredientes,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: queryKeys.ingredients,
    queryFn: () => api.listIngredients(),
  });

  // El mismo modal de "Nuevo ingrediente" que usa la receta.
  const picker = (
    <IngredientPicker
      visible={creando}
      mode="crear"
      onClose={() => setCreando(false)}
      onSelect={(ing) => Toast.show(`«${ing.nombre}» guardado`)}
    />
  );
  const botonCrear = (
    <PrimaryButton
      label="Crear ingrediente"
      icon={<IconPlus color={colors.white} />}
      onPress={() => setCreando(true)}
    />
  );

  if (isPending) {
    return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  }
  if (isError) {
    return (
      <EmptyState
        title="No pudimos cargar tus ingredientes"
        action={<PrimaryButton label="Reintentar" onPress={() => refetch()} />}
      />
    );
  }
  if (ingredientes.length === 0) {
    return (
      <>
        <EmptyState
          icon={<IconIngredients size={48} color={colors.textMuted} />}
          title="Aún no tienes ingredientes"
          message="Agrégalos al crear una receta o desde aquí."
          action={botonCrear}
        />
        {picker}
      </>
    );
  }

  const visibles = filterBySearch(ingredientes, search, (i) => i.nombre);

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <SearchInput value={search} onChangeText={setSearch} placeholder="Buscar ingrediente" />
        <View style={styles.newButton}>{botonCrear}</View>
      </View>

      <FlatList
        data={visibles}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <IngredientCard ingredient={item} onPress={() => verDetalle(item.id)} />}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.noResults}>Sin resultados</Text>}
      />
      {picker}
    </View>
  );
}

const styles = StyleSheet.create({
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
