import { Pressable, StyleSheet, Text, View } from "react-native";

import { IconChevron } from "./icons";
import { colors, fontSize, spacing } from "./theme";

interface Props {
  label: string;
  hint?: string; // segunda línea, más chica y gris
  onPress: () => void;
}

// Fila de una tarjeta que lleva a otra pantalla o hace una acción (Ajustes…).
export function ListRow({ label, hint, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.texts}>
        <Text style={styles.label}>{label}</Text>
        {hint && <Text style={styles.hint}>{hint}</Text>}
      </View>
      <IconChevron />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  pressed: { opacity: 0.6 },
  texts: { flex: 1 },
  label: { fontSize: fontSize.body, color: colors.textPrimary },
  hint: { fontSize: fontSize.caption, color: colors.textSecondary },
});
