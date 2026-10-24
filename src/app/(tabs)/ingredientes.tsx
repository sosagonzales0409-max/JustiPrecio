import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";

import { api, queryKeys } from "@/api";
import { IngredientCard } from "@/features/ingredients/ingredient-card";
import { IngredientPicker } from "@/features/recipes/form/ingredient-picker";
import { Chip } from "@/ui/chip";
import { EmptyState } from "@/ui/empty-state";
import { IconIngredients, IconPlus } from "@/ui/icons";
import { PrimaryButton } from "@/ui/primary-button";
import { filterBySearch } from "@/ui/search";
import { SearchInput } from "@/ui/search-input";
import { colors, fontSize, spacing } from "@/ui/theme";
import { Toast } from "@/ui/toast";

type Filtro = "todos" | "sinPrecio";

const verDetalle = (id: string) => router.push({ pathname: "/ingrediente/[id]", params: { id } });

// Ingredientes (V6): catálogo con buscador y filtro "Sin precio".
export default function IngredientesScreen() {
  const [search, setSearch] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");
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

  const sinPrecio = ingredientes.filter((i) => !i.precioPaquete);
  const base = filtro === "sinPrecio" ? sinPrecio : ingredientes;
  const visibles = filterBySearch(base, search, (i) => i.nombre);

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <SearchInput value={search} onChangeText={setSearch} placeholder="Buscar ingrediente" />
        <View style={styles.newButton}>{botonCrear}</View>
        <View style={styles.filters}>
          <Chip label="Todos" selected={filtro === "todos"} onPress={() => setFiltro("todos")} />
          <Chip
            label={`Sin precio (${sinPrecio.length})`}
            selected={filtro === "sinPrecio"}
            onPress={() => setFiltro("sinPrecio")}
          />
        </View>
      </View>

      <FlatList
        data={visibles}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <IngredientCard ingredient={item} onPress={() => verDetalle(item.id)} />}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.noResults}>
            {filtro === "sinPrecio" && !search ? "Todos tus ingredientes tienen precio" : "Sin resultados"}
          </Text>
        }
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
  filters: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  noResults: {
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: spacing.xl,
  },
});
