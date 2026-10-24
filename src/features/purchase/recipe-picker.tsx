import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api, queryKeys } from "@/api";
import type { RecipeListItem } from "@/contract/recipes";
import { filterBySearch } from "@/ui/search";
import { SearchInput } from "@/ui/search-input";
import { colors, fontSize, radius, spacing } from "@/ui/theme";

interface Props {
  visible: boolean;
  yaAgregadas: string[]; // ids que ya están en el plan
  onClose: () => void;
  onSelect: (receta: { id: string; nombre: string }) => void;
}

// Selector de receta del Plan de compras (V12): hoja que sube desde abajo.
export function RecipePicker({ visible, yaAgregadas, onClose, onSelect }: Props) {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");

  // La misma lista que la pestaña Recetas (misma caché).
  const recetas = useQuery({
    queryKey: queryKeys.recipes,
    queryFn: () => api.listRecipes(),
    enabled: visible,
  });

  // Al cerrar se limpia la búsqueda para que la próxima vez abra desde cero.
  const close = () => {
    setSearch("");
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={close} // botón atrás de Android
    >
      {/* Fondo oscuro: tocarlo cierra el selector */}
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Cerrar" />

      <View style={[styles.sheet, { paddingBottom: spacing.md + insets.bottom }]}>
        <View style={styles.handle} />
        <Text style={styles.title}>Agregar receta</Text>
        <SearchInput value={search} onChangeText={setSearch} placeholder="Buscar receta" />
        <FlatList
          data={filterBySearch(recetas.data ?? [], search, (r) => r.nombre)}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Row
              item={item}
              agregada={yaAgregadas.includes(item.id)}
              onPress={() => {
                onSelect({ id: item.id, nombre: item.nombre });
                close();
              }}
            />
          )}
          ItemSeparatorComponent={Separator}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<Text style={styles.empty}>{recetas.isPending ? "Cargando…" : "Sin resultados"}</Text>}
          style={styles.list}
        />
        <Pressable onPress={close} hitSlop={8} style={styles.cancel}>
          <Text style={styles.cancelLabel}>Cancelar</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

function Row({ item, agregada, onPress }: { item: RecipeListItem; agregada: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={agregada}
      accessibilityState={{ disabled: agregada }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed, agregada && styles.disabled]}>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{item.nombre}</Text>
        <Text style={styles.rowSubtitle}>{item.venderPorPiezas ? `${item.piezas} piezas` : "Entero"}</Text>
      </View>
      {agregada && <Text style={styles.rowSubtitle}>Ya agregada</Text>}
    </Pressable>
  );
}

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    height: "80%",
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.lg,
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.chipInactive,
    marginTop: spacing.sm,
  },
  title: {
    fontSize: fontSize.heading,
    fontWeight: "bold",
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  list: { flex: 1, marginTop: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: spacing.md },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.4 },
  rowText: { flex: 1 },
  rowTitle: { fontSize: fontSize.body, fontWeight: "bold", color: colors.textPrimary },
  rowSubtitle: { fontSize: fontSize.caption, color: colors.textSecondary, marginTop: 2 },
  separator: { height: 1, backgroundColor: colors.border },
  empty: {
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: spacing.xl,
  },
  cancel: { alignSelf: "center", paddingVertical: spacing.md },
  cancelLabel: { fontSize: fontSize.label, fontWeight: "bold", color: colors.textSecondary },
});
