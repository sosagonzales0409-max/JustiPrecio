import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

import { IconSearch } from "./icons";
import { colors, fontSize, inputHeight, radius, spacing } from "./theme";

interface Props {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
}

// Buscador con lupa: mismo alto, borde y foco que los campos de texto.
export function SearchInput({ value, onChangeText, placeholder }: Props) {
  const [enfocado, setEnfocado] = useState(false);
  return (
    <View style={[styles.box, enfocado && styles.boxFocused]}>
      <IconSearch color={colors.placeholder} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setEnfocado(true)}
        onBlur={() => setEnfocado(false)}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        accessibilityLabel={placeholder}
        autoCorrect={false}
        clearButtonMode="while-editing"
        returnKeyType="search"
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    height: inputHeight,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: radius.sm,
  },
  boxFocused: { borderColor: colors.primary, borderWidth: 1.5 },
  input: {
    flex: 1,
    height: "100%",
    padding: 0,
    color: colors.textPrimary,
    fontSize: fontSize.label,
  },
});
