import { useState } from "react";
import { StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

import { FieldLabel } from "./field-label";
import { colors, fontSize, inputHeight, radius, spacing } from "./theme";

interface Props extends TextInputProps {
  label: string;
  error?: string;
}

// Etiqueta + campo de texto + mensaje de error debajo. Al enfocarse, el borde se pone azul.
export function TextField({ label, error, style, onFocus, onBlur, ...inputProps }: Props) {
  const [enfocado, setEnfocado] = useState(false);
  return (
    <View>
      <FieldLabel text={label} />
      <TextInput
        placeholderTextColor={colors.placeholder}
        accessibilityLabel={label}
        {...inputProps}
        onFocus={(e) => {
          setEnfocado(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setEnfocado(false);
          onBlur?.(e);
        }}
        style={[styles.input, enfocado && styles.inputFocused, !!error && styles.inputError, style]}
      />
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: inputHeight,
    color: colors.textPrimary,
    fontSize: fontSize.label,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: radius.sm,
  },
  inputFocused: { borderColor: colors.primary, borderWidth: 1.5 },
  inputError: { borderColor: colors.danger },
  error: { fontSize: fontSize.caption, color: colors.danger, marginTop: spacing.xs },
});
