import { StyleSheet, Text, TextInput, View } from "react-native";

import { FieldLabel } from "./field-label";
import { colors, fontSize, radius, spacing } from "./theme";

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
  return (
    <View>
      <FieldLabel text={label} />
      {!!hint && <Text style={styles.hint}>{hint}</Text>}
      <View style={[styles.box, !!error && styles.boxError]}>
        <Text style={styles.currency}>$</Text>
        <TextInput
          value={value}
          // Algunos teclados escriben coma decimal; se guarda con punto.
          onChangeText={(text) => onChange(text.replace(",", "."))}
          onBlur={onBlur}
          placeholder="0.00"
          placeholderTextColor={colors.textMuted}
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
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.chipInactive,
    borderRadius: radius.sm,
  },
  boxError: { borderColor: colors.danger },
  currency: { fontSize: fontSize.itemTitle, fontWeight: "bold", color: colors.textSecondary },
  input: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: fontSize.itemTitle,
    fontWeight: "bold",
    fontVariant: ["tabular-nums"],
    paddingVertical: spacing.sm,
    marginLeft: spacing.xs,
  },
  error: { fontSize: fontSize.caption, color: colors.danger, marginTop: spacing.xs },
});
