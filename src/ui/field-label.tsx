import { StyleSheet, Text } from "react-native";

import { colors, fontSize, spacing } from "./theme";

// Etiqueta de un campo de formulario.
export function FieldLabel({ text }: { text: string }) {
  return <Text style={styles.label}>{text}</Text>;
}

const styles = StyleSheet.create({
  label: {
    fontSize: fontSize.body,
    fontWeight: "500",
    color: colors.label,
    marginTop: spacing.lg,
    marginBottom: 6,
  },
});
