import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api, queryKeys } from "@/api";
import type { IngredientListItem, NewIngredient, Unidad } from "@/contract/ingredients";
import { IconWarning } from "@/ui/icons";
import { filterBySearch } from "@/ui/search";
import { SearchInput } from "@/ui/search-input";
import { colors, fontSize, radius, spacing } from "@/ui/theme";
import { Toast } from "@/ui/toast";

import { NewIngredientForm } from "./new-ingredient-form";

// Lo que el selector entrega al Paso 2 para crear la línea.
export interface PickedIngredient {
  id: string;
  nombre: string;
  unidad: Unidad; // unidad con la que arranca la línea
  unidades: Unidad[]; // unidades que puede usar la línea (D28)
  piezasPorKg: number | null; // para la nota "≈16 pzas por kg (estimado)"
}

const desdeLista = (item: IngredientListItem): PickedIngredient => ({
  id: item.id,
  nombre: item.nombre,
  unidad: item.unidadHabitual,
  unidades: item.unidadesPermitidas,
  piezasPorKg: item.piezasPorKg,
});

interface Props {
  visible: boolean;
  // "lista": elegir uno de mis ingredientes · "crear": formulario de nuevo ingrediente
  mode: "lista" | "crear";
  yaAgregados?: string[]; // ids que ya están en la receta: no se pueden repetir
  onClose: () => void;
  onSelect: (ingredient: PickedIngredient) => void;
}

// Selector de ingrediente (V4): hoja que sube desde abajo sobre el Paso 2.
export function IngredientPicker({ visible, mode, yaAgregados = [], onClose, onSelect }: Props) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");

  const ingredientes = useQuery({
    queryKey: queryKeys.ingredients,
    queryFn: () => api.listIngredients(),
    enabled: visible && mode === "lista",
  });
  const sugeridos = useQuery({
    queryKey: queryKeys.suggested,
    queryFn: () => api.listSuggestedIngredients(),
    enabled: visible && mode === "crear",
  });

  // Al cerrar se limpia la búsqueda para que la próxima vez abra desde cero.
  const close = () => {
    setSearch("");
    onClose();
  };

  const select = (ingredient: PickedIngredient) => {
    onSelect(ingredient);
    close();
  };

  // Se guarda en el catálogo al momento (D22) y se agrega a la receta.
  const crear = useMutation({
    mutationFn: ({ data }: { data: NewIngredient; unidadUso?: Unidad }) => api.saveIngredient(data),
    onSuccess: (creado, { data, unidadUso }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.ingredients });
      // Si la usuaria cambió cómo lo compra, la unidad del sugerido puede ya no aplicar.
      const permitida = unidadUso && creado.unidadesPermitidas.includes(unidadUso);
      select({ ...desdeLista(creado), unidad: permitida ? unidadUso : data.presentacionUnidad });
    },
    onError: (error) => Toast.show(error.message, "error"),
  });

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

        {mode === "crear" ? (
          <>
            <Text style={styles.title}>Nuevo ingrediente</Text>
            <KeyboardAwareScrollView
              bottomOffset={spacing.lg}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {/* key: el formulario se monta de nuevo (vacío) cada vez que se abre */}
              <NewIngredientForm
                key={String(visible)}
                sugeridos={sugeridos.data ?? []}
                guardando={crear.isPending}
                onUsarExistente={(item) => select(desdeLista(item))}
                onSave={(data, unidadUso) => crear.mutate({ data, unidadUso })}
              />
              <Pressable onPress={close} hitSlop={8} style={styles.cancel}>
                <Text style={styles.cancelLabel}>Cancelar</Text>
              </Pressable>
            </KeyboardAwareScrollView>
          </>
        ) : (
          <>
            <Text style={styles.title}>Agregar ingrediente</Text>
            <SearchInput value={search} onChangeText={setSearch} placeholder="Buscar ingrediente" />
            <FlatList
              data={filterBySearch(ingredientes.data ?? [], search, (i) => i.nombre)}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <OwnRow
                  item={item}
                  agregado={yaAgregados.includes(item.id)}
                  onPress={() => select(desdeLista(item))}
                />
              )}
              ItemSeparatorComponent={Separator}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <Text style={styles.empty}>{ingredientes.isPending ? "Cargando…" : "Sin resultados"}</Text>
              }
              style={styles.list}
            />
            <Pressable onPress={close} hitSlop={8} style={styles.cancel}>
              <Text style={styles.cancelLabel}>Cancelar</Text>
            </Pressable>
          </>
        )}
      </View>
    </Modal>
  );
}

function OwnRow({
  item,
  agregado,
  onPress,
}: {
  item: IngredientListItem;
  agregado: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={agregado}
      accessibilityState={{ disabled: agregado }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed, agregado && styles.disabled]}>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{item.nombre}</Text>
        <Text style={styles.rowSubtitle}>{item.presentacion}</Text>
      </View>
      {agregado ? (
        <Text style={styles.rowSubtitle}>Ya agregado</Text>
      ) : item.costoUnitario ? (
        <Text style={styles.rowPrice}>{item.costoUnitario}</Text>
      ) : (
        <View style={styles.noPrice}>
          <IconWarning size={fontSize.caption} />
          <Text style={styles.noPriceText}>sin precio</Text>
        </View>
      )}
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
  rowPrice: {
    fontSize: fontSize.body,
    color: colors.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  noPrice: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  noPriceText: { fontSize: fontSize.caption, fontWeight: "600", color: colors.warning },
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
