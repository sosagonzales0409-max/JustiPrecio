import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { FieldLabel } from './field-label';
import { colors, fontSize, radius, spacing } from './theme';

interface Props extends TextInputProps {
  label: string;
  error?: string;
}

// Etiqueta + campo de texto + mensaje de error debajo.
export function TextField({ label, error, style, ...inputProps }: Props) {
  return (
    <View>
      <FieldLabel text={label} />
      <TextInput
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={label}
        {...inputProps}
        style={[styles.input, !!error && styles.inputError, style]}
      />
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    color: colors.textPrimary,
    fontSize: fontSize.body,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.chipInactive,
    borderRadius: radius.sm,
  },
  inputError: { borderColor: colors.danger },
  error: { fontSize: fontSize.caption, color: colors.danger, marginTop: spacing.xs },
});
