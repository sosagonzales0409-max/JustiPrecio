import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Constants from "expo-constants";
import { Controller, useForm } from "react-hook-form";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api, desarrollo, queryKeys } from "@/api";
import { settingsSchema, type Settings } from "@/contract/settings";
import { GananciaPicker } from "@/features/pricing/ganancia-picker";
import { IconChevron } from "@/ui/icons";
import { MoneyField } from "@/ui/money-field";
import { PrimaryButton } from "@/ui/primary-button";
import { TextField } from "@/ui/text-field";
import { colors, fontSize, radius, spacing } from "@/ui/theme";
import { Toast } from "@/ui/toast";

// El respaldo .db (exportar/importar) todavía no está hecho.
const proximamente = () => Alert.alert("Próximamente", "Pronto podrás respaldar tus datos.");

// Ajustes (V9): se carga y luego se muestra el formulario.
export default function AjustesScreen() {
  const { data } = useQuery({ queryKey: queryKeys.settings, queryFn: () => api.getSettings() });
  if (!data) return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  return <AjustesForm ajustes={data} />;
}

function AjustesForm({ ajustes }: { ajustes: Settings }) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const { control, handleSubmit, formState, reset } = useForm<Settings>({
    resolver: zodResolver(settingsSchema),
    defaultValues: ajustes,
    mode: "onTouched",
  });

  const guardar = useMutation({
    mutationFn: (datos: Settings) => api.updateSettings(datos),
    onSuccess: (_, datos) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.settings });
      reset(datos); // lo guardado pasa a ser el "sin cambios"
      Toast.show("Ajustes guardados");
    },
    onError: () => Toast.show("No se pudieron guardar los ajustes", "error"),
  });

  // Solo desarrollo: pide confirmación, ejecuta y hace que todas las pantallas recarguen.
  const confirmar = (titulo: string, mensaje: string, boton: string, accion: () => Promise<void>) =>
    Alert.alert(titulo, mensaje, [
      { text: "Cancelar", style: "cancel" },
      {
        text: boton,
        style: "destructive",
        onPress: () =>
          accion()
            .then(() => queryClient.invalidateQueries())
            .catch(() => Toast.show("No se pudo completar", "error")),
      },
    ]);

  return (
    <KeyboardAwareScrollView
      bottomOffset={spacing.lg}
      contentContainerStyle={[styles.content, { paddingBottom: spacing.xl + insets.bottom }]}
      keyboardShouldPersistTaps="handled">
      <Seccion titulo="Mi negocio" />
      <Controller
        control={control}
        name="nombreNegocio"
        render={({ field, fieldState }) => (
          <TextField
            label="Nombre del negocio"
            placeholder="Ej. Pastelería Luna"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="contacto"
        render={({ field, fieldState }) => (
          <TextField
            label="Contacto (opcional)"
            placeholder="Ej. 55 1234 5678"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
          />
        )}
      />

      <Seccion titulo="Para tus recetas nuevas" />
      <Text style={styles.label}>Ganancia</Text>
      <Controller
        control={control}
        name="gananciaPct"
        render={({ field }) => <GananciaPicker value={field.value} onChange={field.onChange} />}
      />
      <Controller
        control={control}
        name="gastosFijos"
        render={({ field, fieldState }) => (
          <MoneyField
            label="Gastos fijos"
            hint="Luz, gas, agua… por receta"
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="redondear"
        render={({ field }) => (
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Redondear precio</Text>
            <Switch
              value={field.value}
              onValueChange={field.onChange}
              trackColor={{ false: colors.chipInactive, true: colors.primary }}
              thumbColor={colors.white}
              accessibilityLabel="Redondear precio"
            />
          </View>
        )}
      />

      {formState.isDirty && (
        <PrimaryButton
          label={guardar.isPending ? "Guardando…" : "Guardar"}
          onPress={handleSubmit((datos) => !guardar.isPending && guardar.mutate(datos))}
          style={styles.save}
        />
      )}

      <Seccion titulo="Mis datos" />
      <View style={styles.card}>
        <Fila texto="Exportar respaldo" onPress={proximamente} />
        <View style={styles.divider} />
        <Fila texto="Importar respaldo" onPress={proximamente} />
      </View>

      {__DEV__ && (
        <>
          <Seccion titulo="Desarrollo (no sale en la app publicada)" />
          <View style={styles.card}>
            <Fila
              texto="Cargar ejemplos"
              onPress={() =>
                confirmar("¿Cargar ejemplos?", "Se reemplazan tus recetas e ingredientes.", "Cargar", async () => {
                  await desarrollo.cargarEjemplos();
                  Toast.show("Ejemplos cargados");
                })
              }
            />
            <View style={styles.divider} />
            <Fila
              texto="Borrar todo"
              onPress={() =>
                confirmar("¿Borrar todo?", "La app queda como recién instalada.", "Borrar", async () => {
                  await desarrollo.borrarTodo();
                  reset(await api.getSettings());
                  Toast.show("Datos borrados");
                })
              }
            />
          </View>
        </>
      )}

      <Seccion titulo="Acerca de" />
      <Text style={styles.version}>Versión {Constants.expoConfig?.version ?? "—"}</Text>
    </KeyboardAwareScrollView>
  );
}

// Título de sección: chico, en mayúsculas y gris.
function Seccion({ titulo }: { titulo: string }) {
  return <Text style={styles.section}>{titulo}</Text>;
}

function Fila({ texto, onPress }: { texto: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Text style={styles.rowText}>{texto}</Text>
      <IconChevron />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1 },
  content: { padding: spacing.lg, paddingTop: 0 },
  section: {
    fontSize: fontSize.caption,
    fontWeight: "bold",
    color: colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: spacing.xl,
  },
  label: { fontSize: fontSize.label, color: colors.textPrimary, marginTop: spacing.lg, marginBottom: spacing.xs },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.lg,
  },
  switchLabel: { fontSize: fontSize.label, color: colors.textPrimary },
  save: { marginTop: spacing.xl },
  card: { marginTop: spacing.sm, backgroundColor: colors.card, borderRadius: radius.md },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  pressed: { opacity: 0.6 },
  rowText: { fontSize: fontSize.body, color: colors.textPrimary },
  divider: { height: 1, backgroundColor: colors.border, marginHorizontal: spacing.lg },
  version: { fontSize: fontSize.body, color: colors.textSecondary, marginTop: spacing.sm },
});
