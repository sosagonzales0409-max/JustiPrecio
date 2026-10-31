import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

import { colors, fontSize, radius, spacing } from "./theme";

interface Props {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: ReactNode; // va después del texto (ej. candado de Pro)
  accessibilityLabel?: string;
}

// Opción seleccionable: azul cuando está activa, gris cuando no.
export function Chip({ label, selected, onPress, icon, accessibilityLabel }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      style={[styles.chip, selected && styles.selected]}>
      <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: 36,
    flexDirection: "row",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.chipInactive,
    borderRadius: radius.lg,
    justifyContent: "center",
    alignItems: "center",
  },
  selected: { backgroundColor: colors.primary },
  label: { fontSize: fontSize.caption, fontWeight: "bold", color: colors.textPrimary },
  selectedLabel: { color: colors.white },
});
