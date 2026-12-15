import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { FieldLabel } from "./field-label";
import { colors, fontSize, inputHeight, radius, spacing } from "./theme";

interface Props {
  label: string;
  hint?: string; // explicación bajo la etiqueta
  value: string; // pesos como texto decimal, ej. "25.50"
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
}

// Campo para un monto en pesos: "$" fijo + teclado numérico.
export function MoneyField({ label, hint, value, onChange, onBlur, error }: Props) {
  const [enfocado, setEnfocado] = useState(false);
  return (
    <View>
      <FieldLabel text={label} />
      {!!hint && <Text style={styles.hint}>{hint}</Text>}
      <View style={[styles.box, enfocado && styles.boxFocused, !!error && styles.boxError]}>
        <Text style={styles.currency}>$</Text>
        <TextInput
          value={value}
          // Algunos teclados escriben coma decimal; se guarda con punto.
          onChangeText={(text) => onChange(text.replace(",", "."))}
          onFocus={() => setEnfocado(true)}
          onBlur={() => {
            setEnfocado(false);
            onBlur?.();
          }}
          placeholder="0.00"
          placeholderTextColor={colors.placeholder}
          keyboardType="decimal-pad"
          accessibilityLabel={label}
          style={styles.input}
        />
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: fontSize.caption, color: colors.textSecondary, marginBottom: spacing.xs },
  box: {
    flexDirection: "row",
    alignItems: "center",
    width: 180,
    height: inputHeight,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: radius.sm,
  },
  boxFocused: { borderColor: colors.primary, borderWidth: 1.5 },
  boxError: { borderColor: colors.danger },
  currency: { fontSize: fontSize.itemTitle, fontWeight: "bold", color: colors.placeholder },
  input: {
    flex: 1,
    height: "100%",
    color: colors.textPrimary,
    fontSize: fontSize.itemTitle,
    fontWeight: "bold",
    fontVariant: ["tabular-nums"],
    paddingVertical: 0,
    marginLeft: spacing.xs,
  },
  error: { fontSize: fontSize.caption, color: colors.danger, marginTop: spacing.xs },
});
