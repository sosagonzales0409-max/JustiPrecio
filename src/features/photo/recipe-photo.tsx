import { Image } from "expo-image";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { IconAddPhoto } from "@/ui/icons";
import { colors, headerIcon, radius, spacing } from "@/ui/theme";

import type { FotoReceta } from "./use-foto-receta";

// Foto del producto: solo se ve si existe. Se cambia o quita con el ícono del encabezado.
export function RecipePhoto({ foto, guardando }: FotoReceta) {
  if (guardando) {
    return (
      <View style={styles.guardando}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (!foto) return null;

  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Foto del producto">
      <Image
        source={{ uri: foto.uri }}
        style={[styles.foto, { aspectRatio: foto.ancho / foto.alto }]}
        contentFit="cover"
      />
    </Pressable>
  );
}

// Ícono del encabezado para agregar, cambiar o quitar la foto.
export function PhotoHeaderButton({ abrirOpciones }: Pick<FotoReceta, "abrirOpciones">) {
  return (
    <Pressable onPress={abrirOpciones} hitSlop={8} accessibilityLabel="Foto del producto" style={styles.headerButton}>
      <IconAddPhoto size={headerIcon.size} color={headerIcon.color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  guardando: { height: 96, justifyContent: "center", alignItems: "center" },
  foto: {
    width: "100%",
    borderRadius: radius.md,
    backgroundColor: colors.chipInactive,
    marginBottom: spacing.sm,
  },
  headerButton: {
    width: headerIcon.touch,
    height: headerIcon.touch,
    justifyContent: "center",
    alignItems: "center",
  },
});
