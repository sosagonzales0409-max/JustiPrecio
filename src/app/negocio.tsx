import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { Controller, useForm } from "react-hook-form";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api, queryKeys } from "@/api";
import { businessSchema, type Business } from "@/contract/business";
import { useLogo } from "@/features/photo/use-foto-receta";
import { IconAddPhoto } from "@/ui/icons";
import { PrimaryButton } from "@/ui/primary-button";
import { TextField } from "@/ui/text-field";
import { colors, fontSize, spacing } from "@/ui/theme";
import { Toast } from "@/ui/toast";

const LOGO = 96;

// Campos del formulario, en orden. Todos opcionales.
const CAMPOS: { name: keyof Business; label: string; placeholder: string }[] = [
  { name: "nombreNegocio", label: "Nombre del negocio", placeholder: "Ej. Pastelería Luna" },
  { name: "contacto", label: "WhatsApp o teléfono", placeholder: "Ej. 55 1234 5678" },
  { name: "redesSociales", label: "Redes sociales", placeholder: "Ej. @pasteleria.luna" },
  { name: "zonaEntrega", label: "Zona de entrega", placeholder: "Ej. Coyoacán y Tlalpan" },
  { name: "horario", label: "Días y horario", placeholder: "Ej. Lun a sáb, 9 a 7" },
];

// Mi negocio: logo y datos que salen en las fichas de Compartir.
export default function NegocioScreen() {
  const { data } = useQuery({ queryKey: queryKeys.business, queryFn: () => api.getBusiness() });
  if (!data) return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  return <NegocioForm negocio={data} />;
}

function NegocioForm({ negocio }: { negocio: Business }) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const logo = useLogo();

  const { control, handleSubmit, formState, reset } = useForm<Business>({
    resolver: zodResolver(businessSchema),
    defaultValues: negocio,
    mode: "onTouched",
  });

  const guardar = useMutation({
    mutationFn: (datos: Business) => api.updateBusiness(datos),
    onSuccess: (_, datos) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.business });
      // La ficha de Compartir muestra estos datos.
      queryClient.invalidateQueries({ queryKey: ["pricing"] });
      reset(datos); // lo guardado pasa a ser el "sin cambios"
      Toast.show("Datos guardados");
    },
    onError: () => Toast.show("No se pudieron guardar los datos", "error"),
  });

  return (
    <KeyboardAwareScrollView
      bottomOffset={spacing.lg}
      contentContainerStyle={[styles.content, { paddingBottom: spacing.xl + insets.bottom }]}
      keyboardShouldPersistTaps="handled">
      <Pressable
        onPress={logo.abrirOpciones}
        accessibilityRole="button"
        accessibilityLabel="Logo"
        style={({ pressed }) => [styles.logoBox, pressed && styles.pressed]}>
        <View style={styles.logo}>
          {logo.guardando ? (
            <ActivityIndicator color={colors.primary} />
          ) : logo.foto ? (
            <Image source={{ uri: logo.foto.uri }} style={styles.logoImagen} contentFit="cover" />
          ) : (
            <IconAddPhoto />
          )}
        </View>
        <Text style={styles.logoTexto}>{logo.foto ? "Cambiar logo" : "Agregar logo"}</Text>
      </Pressable>
      <Text style={styles.hint}>Sale en las fichas que compartes</Text>

      {CAMPOS.map((c) => (
        <Controller
          key={c.name}
          control={control}
          name={c.name}
          render={({ field, fieldState }) => (
            <TextField
              label={c.label}
              placeholder={c.placeholder}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
              maxLength={60}
            />
          )}
        />
      ))}

      {formState.isDirty && (
        <PrimaryButton
          label={guardar.isPending ? "Guardando…" : "Guardar"}
          onPress={handleSubmit((datos) => !guardar.isPending && guardar.mutate(datos))}
          style={styles.save}
        />
      )}
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1 },
  content: { padding: spacing.lg },
  logoBox: { alignSelf: "center", alignItems: "center", gap: spacing.sm },
  pressed: { opacity: 0.7 },
  logo: {
    width: LOGO,
    height: LOGO,
    borderRadius: LOGO / 2,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.primary,
    backgroundColor: colors.card,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  logoImagen: { width: "100%", height: "100%" },
  logoTexto: { fontSize: fontSize.label, fontWeight: "bold", color: colors.primary },
  hint: { fontSize: fontSize.caption, color: colors.textSecondary, textAlign: "center", marginTop: spacing.xs },
  save: { marginTop: spacing.xl },
});
