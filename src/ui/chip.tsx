import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fontSize, radius, spacing } from './theme';

interface Props {
  label: string;
  selected: boolean;
  onPress: () => void;
}

// Opción seleccionable: azul cuando está activa, gris cuando no.
export function Chip({ label, selected, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.chip, selected && styles.selected]}>
      <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: 36,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.chipInactive,
    borderRadius: radius.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selected: { backgroundColor: colors.primary },
  label: { fontSize: fontSize.caption, fontWeight: 'bold', color: colors.textPrimary },
  selectedLabel: { color: colors.white },
});
