import { StyleSheet, Text } from "react-native";

import { colors, fontSize, spacing } from "./theme";

// Etiqueta de un campo de formulario.
export function FieldLabel({ text }: { text: string }) {
  return <Text style={styles.label}>{text}</Text>;
}

const styles = StyleSheet.create({
  label: {
    fontSize: fontSize.label,
    color: colors.textPrimary,
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },
});
