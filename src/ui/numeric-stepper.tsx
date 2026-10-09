import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, radius } from './theme';

interface Props {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  accessibilityLabel?: string;
}

// Selector de cantidad con botones − y +.
export function NumericStepper({ value, onChange, min = 0, max = 9999, accessibilityLabel }: Props) {
  const canDecrease = value > min;
  const canIncrease = value < max;

  return (
    <View
      style={styles.container}
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'increment' && canIncrease) onChange(value + 1);
        if (e.nativeEvent.actionName === 'decrement' && canDecrease) onChange(value - 1);
      }}>
      <Pressable
        onPress={() => canDecrease && onChange(value - 1)}
        disabled={!canDecrease}
        hitSlop={4}
        style={styles.button}>
        <Text style={[styles.sign, !canDecrease && styles.disabled]}>−</Text>
      </Pressable>
      <Text style={styles.value}>{value}</Text>
      <Pressable
        onPress={() => canIncrease && onChange(value + 1)}
        disabled={!canIncrease}
        hitSlop={4}
        style={styles.button}>
        <Text style={[styles.sign, !canIncrease && styles.disabled]}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.background,
    borderRadius: radius.md,
    height: 44,
    overflow: 'hidden',
  },
  button: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  sign: { fontSize: fontSize.heading, fontWeight: 'bold', color: colors.textPrimary },
  disabled: { color: colors.textMuted },
  value: {
    fontSize: fontSize.itemTitle,
    fontWeight: 'bold',
    color: colors.textPrimary,
    minWidth: 36,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
