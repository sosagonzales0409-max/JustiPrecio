import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useNavigation } from "expo-router";
import { usePreventRemove } from "expo-router/react-navigation";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView, KeyboardStickyView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api, queryKeys } from "@/api";
import { requiredMoney } from "@/contract/common";
import type { IngredientListItem } from "@/contract/ingredients";
import { MoneyField } from "@/ui/money-field";
import { PrimaryButton } from "@/ui/primary-button";
import { filterBySearch } from "@/ui/search";
import { SearchInput } from "@/ui/search-input";
import { colors, fontSize, radius, spacing } from "@/ui/theme";
import { Toast } from "@/ui/toast";

const precioSchema = requiredMoney("Escribe el precio");

const guardadoDe = (i: IngredientListItem) => i.precioPaquete?.amount ?? "";

// "45" y "45.00" son el mismo precio: no cuenta como cambio.
const mismoPrecio = (a: string, b: string) =>
  a.trim() === "" || b.trim() === "" ? a.trim() === b.trim() : Number(a) === Number(b);

// Actualizar precios rápido (D55): todos los ingredientes con su precio editable,
// por ejemplo al volver del súper. Solo el precio; el paquete se cambia en el detalle.
export default function PreciosScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  // Lo que se ha escrito, por id; los que no se tocan no están.
  const [textos, setTextos] = useState<Record<string, string>>({});
  const [guardado, setGuardado] = useState(false);

  const { data: ingredientes, isPending } = useQuery({
    queryKey: queryKeys.ingredients,
    queryFn: () => api.listIngredients(),
  });

  const editados = (ingredientes ?? []).filter((i) => i.id in textos && !mismoPrecio(textos[i.id], guardadoDe(i)));
  const conError = editados.filter((i) => !precioSchema.safeParse(textos[i.id]).success);

  const guardar = useMutation({
    mutationFn: () =>
      api.updateIngredientPrices({ precios: editados.map((i) => ({ id: i.id, precio: textos[i.id].trim() })) }),
    onSuccess: ({ guardados, recetasAfectadas }) => {
      // Cambian precios de ingredientes, costos de recetas y sus avisos.
      queryClient.invalidateQueries({ queryKey: queryKeys.ingredients });
      queryClient.invalidateQueries({ queryKey: queryKeys.recipes });
      queryClient.invalidateQueries({ queryKey: ["pricing"] });
      const recetas = recetasAfectadas === 1 ? "1 receta cambió" : `${recetasAfectadas} recetas cambiaron`;
      Toast.show(`${guardados === 1 ? "1 precio guardado" : `${guardados} precios guardados`} · ${recetas}`);
      setGuardado(true);
    },
    onError: (error) => Toast.show(error.message, "error"),
  });

  // Ya guardado: se sale en el siguiente render, cuando usePreventRemove ya se apagó.
  useEffect(() => {
    if (guardado) router.back();
  }, [guardado]);

  usePreventRemove(editados.length > 0 && !guardado, ({ data }) => {
    Alert.alert("¿Descartar cambios?", "Los precios que escribiste no se guardan.", [
      { text: "Seguir editando", style: "cancel" },
      { text: "Descartar", style: "destructive", onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  if (isPending) return <ActivityIndicator style={styles.loading} color={colors.primary} />;

  const visibles = filterBySearch(ingredientes ?? [], search, (i) => i.nombre);
  const hayCambios = editados.length > 0;

  const intentarGuardar = () => {
    if (guardar.isPending) return;
    if (conError.length > 0) {
      Alert.alert("Revisa los precios", `Hay un precio no válido en: ${conError.map((i) => i.nombre).join(", ")}`);
      return;
    }
    guardar.mutate();
  };

  return (
    <View style={styles.container}>
      <KeyboardAwareScrollView
        bottomOffset={spacing.lg + (hayCambios ? FOOTER : 0)}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: spacing.xl + insets.bottom + (hayCambios ? FOOTER : 0) },
        ]}
        keyboardShouldPersistTaps="handled">
        <SearchInput value={search} onChangeText={setSearch} placeholder="Buscar ingrediente" />

        {ingredientes?.length === 0 && <Text style={styles.empty}>Aún no tienes ingredientes</Text>}
        {visibles.length === 0 && !!ingredientes?.length && (
          <Text style={styles.empty}>No hay ingredientes con «{search.trim()}»</Text>
        )}

        {visibles.map((i) => {
          const texto = textos[i.id] ?? guardadoDe(i);
          const malo = conError.some((e) => e.id === i.id);
          return (
            <View key={i.id} style={styles.card}>
              <MoneyField
                label={i.nombre}
                hint={i.presentacion}
                value={texto}
                onChange={(valor) => setTextos((t) => ({ ...t, [i.id]: valor }))}
                error={malo ? "Precio no válido" : undefined}
              />
            </View>
          );
        })}
      </KeyboardAwareScrollView>

      {hayCambios && (
        // Sigue visible arriba del teclado mientras se escribe.
        <KeyboardStickyView offset={{ opened: insets.bottom }} style={styles.footerWrap}>
          <View style={[styles.footer, { paddingBottom: spacing.md + insets.bottom }]}>
            <PrimaryButton
              label={
                guardar.isPending
                  ? "Guardando…"
                  : `Guardar ${editados.length} ${editados.length === 1 ? "cambio" : "cambios"}`
              }
              onPress={intentarGuardar}
            />
          </View>
        </KeyboardStickyView>
      )}
    </View>
  );
}

// Alto aproximado del pie con el botón, para que no tape el último ingrediente.
const FOOTER = 80;

const styles = StyleSheet.create({
  container: { flex: 1 },
  loading: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.md },
  empty: { fontSize: fontSize.body, color: colors.textMuted, textAlign: "center", marginTop: spacing.xl },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.lg },
  footerWrap: { position: "absolute", left: 0, right: 0, bottom: 0 },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
