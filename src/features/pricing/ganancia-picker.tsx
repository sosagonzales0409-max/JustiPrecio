import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { Chip } from "@/ui/chip";
import { colors, fontSize, radius, spacing } from "@/ui/theme";

const OPCIONES = [50, 100, 150, 200];

interface Props {
  value: number; // porcentaje, ej. 150
  onChange: (value: number) => void;
}

// Ganancia sobre el costo: chips con lo común + "Otro" para escribir (D36).
export function GananciaPicker({ value, onChange }: Props) {
  const esOtro = !OPCIONES.includes(value);
  const [editando, setEditando] = useState(esOtro);
  const [texto, setTexto] = useState(esOtro ? String(value) : "");

  const aplicarTexto = () => {
    const numero = parseInt(texto, 10);
    if (Number.isFinite(numero) && numero >= 0) onChange(numero);
    else setTexto(String(value));
  };

  return (
    <View>
      <View style={styles.chips}>
        {OPCIONES.map((pct) => (
          <Chip
            key={pct}
            label={`${pct}%`}
            selected={!editando && value === pct}
            onPress={() => {
              setEditando(false);
              onChange(pct);
            }}
          />
        ))}
        <Chip
          label={esOtro && !editando ? `Otro: ${value}%` : "Otro"}
          selected={editando || esOtro}
          onPress={() => {
            setTexto(String(value));
            setEditando(true);
          }}
        />
      </View>

      {editando && (
        <View style={styles.otro}>
          <TextInput
            value={texto}
            onChangeText={(t) => setTexto(t.replace(/\D/g, ""))}
            onEndEditing={aplicarTexto}
            onSubmitEditing={aplicarTexto}
            keyboardType="number-pad"
            autoFocus
            maxLength={4}
            accessibilityLabel="Ganancia en porcentaje"
            style={styles.input}
          />
          <Text style={styles.percent}>%</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  otro: { flexDirection: "row", alignItems: "center", gap: spacing.xs, marginTop: spacing.sm },
  input: {
    width: 90,
    color: colors.textPrimary,
    fontSize: fontSize.itemTitle,
    fontWeight: "bold",
    fontVariant: ["tabular-nums"],
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.sm,
  },
  percent: { fontSize: fontSize.itemTitle, fontWeight: "bold", color: colors.textSecondary },
});
