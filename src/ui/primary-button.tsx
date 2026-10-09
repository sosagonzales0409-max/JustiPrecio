import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { buttonHeight, colors, fontSize, radius, spacing } from './theme';

interface Props {
  label: string;
  onPress: () => void;
  icon?: ReactNode;
  // primary: azul, la acción principal · secondary: gris, la que la acompaña
  variant?: 'primary' | 'secondary';
  style?: StyleProp<ViewStyle>;
}

export function PrimaryButton({ label, onPress, icon, variant = 'primary', style }: Props) {
  const secondary = variant === 'secondary';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondary,
        pressed && styles.pressed,
        style,
      ]}>
      <View style={styles.content}>
        {icon}
        {/* En pantallas angostas la letra se reduce en vez de partirse en dos líneas */}
        <Text
          style={[styles.label, secondary && styles.secondaryLabel]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: buttonHeight.action,
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  secondary: { backgroundColor: colors.chipInactive },
  pressed: { opacity: 0.7 },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  label: { fontSize: fontSize.label, fontWeight: 'bold', color: colors.white },
  secondaryLabel: { color: colors.textPrimary },
});
