import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Constants from "expo-constants";
import { useState } from "react";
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
import {
  compartirCopia,
  descartarCopia,
  elegirArchivo,
  ErrorCopia,
  exportarCopia,
  fechaAntesDeImportar,
  guardarCopia,
  reemplazarConCopia,
  revisarAntesDeImportar,
  revisarCopia,
  tieneDatos,
  type CopiaExportada,
  type CopiaRevisada,
} from "@/db/respaldo";
import { GananciaPicker } from "@/features/pricing/ganancia-picker";
import { IconChevron } from "@/ui/icons";
import { MoneyField } from "@/ui/money-field";
import { PrimaryButton } from "@/ui/primary-button";
import { TextField } from "@/ui/text-field";
import { colors, fontSize, radius, spacing } from "@/ui/theme";
import { Toast } from "@/ui/toast";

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

  // Los datos cambiaron por completo (importar, borrar todo): todas las
  // pantallas recargan y el formulario toma los Ajustes nuevos.
  const datosCambiados = async () => {
    await queryClient.invalidateQueries();
    reset(await api.getSettings());
  };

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
      <TarjetaRespaldo onDatosCambiados={datosCambiados} />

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
                  await datosCambiados();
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

// Exportar / importar el archivo de datos (src/db/respaldo.ts) y volver a los
// datos de antes de la última importación.
function TarjetaRespaldo({ onDatosCambiados }: { onDatosCambiados: () => Promise<void> }) {
  const [ocupado, setOcupado] = useState<string | null>(null);
  // Se lee en cada render: es solo revisar si existe un archivo.
  const antes = fechaAntesDeImportar();

  const exportar = () => {
    let copia: CopiaExportada;
    try {
      copia = exportarCopia();
    } catch (error) {
      console.error("exportarCopia", error);
      Alert.alert("No se pudo crear el respaldo", "Inténtalo de nuevo.");
      return;
    }
    Alert.alert("Respaldo listo", `${copia.nombre}\n\nGuárdalo fuera del teléfono: Drive, correo o WhatsApp.`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Compartir",
        onPress: () =>
          compartirCopia(copia).catch((error) => {
            console.error("compartirCopia", error);
            Alert.alert("No se pudo compartir", "Inténtalo de nuevo o usa «Guardar».");
          }),
      },
      {
        text: "Guardar",
        onPress: () =>
          guardarCopia(copia)
            .then(() => Toast.show("Respaldo guardado"))
            .catch((error) => {
              if (cancelado(error)) return;
              console.error("guardarCopia", error);
              Alert.alert("No se pudo guardar", "Inténtalo de nuevo o usa «Compartir».");
            }),
      },
    ]);
  };

  // Revisa la copia (sin tocar los datos) y la muestra para confirmar.
  const revisarYConfirmar = async (
    revisar: () => Promise<CopiaRevisada>,
    textos: (copia: CopiaRevisada) => { titulo: string; mensaje: string; boton: string; destructivo: boolean },
    listo: string,
  ) => {
    setOcupado("Revisando el respaldo…");
    let copia: CopiaRevisada;
    try {
      copia = await revisar();
    } catch (error) {
      if (error instanceof ErrorCopia) {
        Alert.alert("No se puede usar este archivo", error.message);
      } else {
        console.error("revisarCopia", error);
        Alert.alert("No se pudo leer el archivo", "Inténtalo de nuevo o prueba con otro.");
      }
      return;
    } finally {
      setOcupado(null);
    }

    const t = textos(copia);
    Alert.alert(
      t.titulo,
      t.mensaje,
      [
        { text: "Cancelar", style: "cancel", onPress: () => descartarCopia(copia) },
        {
          text: t.boton,
          style: t.destructivo ? "destructive" : "default",
          onPress: async () => {
            try {
              reemplazarConCopia(copia);
            } catch (error) {
              console.error("reemplazarConCopia", error);
              Alert.alert("No se pudo importar", "Tus datos no cambiaron.");
              return;
            }
            await onDatosCambiados();
            Toast.show(listo);
          },
        },
      ],
      { cancelable: true, onDismiss: () => descartarCopia(copia) },
    );
  };

  const cuantos = ({ resumen }: CopiaRevisada) =>
    [resumen.negocio, `${resumen.recetas} recetas · ${resumen.ingredientes} ingredientes`].filter(Boolean).join("\n");

  const importar = async () => {
    let elegido;
    try {
      elegido = await elegirArchivo();
    } catch (error) {
      console.error("elegirArchivo", error);
      Alert.alert("No se pudo abrir el archivo", "Inténtalo de nuevo.");
      return;
    }
    if (!elegido) return;
    const archivo = elegido;
    // App vacía: no hay nada que reemplazar ni que guardar.
    const vacia = !tieneDatos();
    revisarYConfirmar(
      () => revisarCopia(archivo),
      (copia) =>
        vacia
          ? { titulo: "¿Importar estos datos?", mensaje: cuantos(copia), boton: "Importar", destructivo: false }
          : {
              titulo: "¿Reemplazar tus datos?",
              mensaje: `${cuantos(copia)}\n\nSe reemplazan todos tus datos. Podrás volver a ellos.`,
              boton: "Reemplazar",
              destructivo: true,
            },
      "Datos importados",
    );
  };

  const volver = () =>
    revisarYConfirmar(
      revisarAntesDeImportar,
      (copia) => ({
        titulo: "¿Volver a tus datos anteriores?",
        mensaje: `${cuantos(copia)}\n\nTus datos actuales se guardan, por si cambias de opinión.`,
        boton: "Volver",
        destructivo: true,
      }),
      "Datos recuperados",
    );

  if (ocupado) {
    return (
      <View style={[styles.card, styles.row]}>
        <Text style={styles.rowText}>{ocupado}</Text>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Fila texto="Exportar respaldo" onPress={exportar} />
      <View style={styles.divider} />
      <Fila texto="Importar respaldo" onPress={importar} />
      {antes && (
        <>
          <View style={styles.divider} />
          <Fila texto={`Volver a tus datos del ${fechaCorta(antes)}`} onPress={volver} />
        </>
      )}
    </View>
  );
}

// El usuario cerró el selector de carpeta sin elegir.
const cancelado = (error: unknown) => /cancel/i.test(error instanceof Error ? error.message : String(error));

// "15 oct, 18:40"
const fechaCorta = (fecha: Date) =>
  fecha.toLocaleString("es-MX", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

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
