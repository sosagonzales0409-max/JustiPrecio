import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { GANANCIA_MAX } from "@/contract/pricing";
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

  // Se aplica mientras se escribe: en Android, esconder el teclado no siempre
  // termina la edición, y el valor se quedaría sin llegar a la pantalla.
  // Más del tope se queda en el tope (si no, Guardar fallaría sin aviso).
  const escribir = (t: string) => {
    const limpio = t.replace(/\D/g, "");
    if (limpio === "") {
      setTexto("");
      return;
    }
    const numero = Math.min(parseInt(limpio, 10), GANANCIA_MAX);
    setTexto(String(numero));
    onChange(numero);
  };

  // Al terminar, un campo vacío regresa al valor vigente.
  const alTerminar = () => {
    if (texto === "") setTexto(String(value));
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
            onChangeText={escribir}
            onEndEditing={alTerminar}
            onSubmitEditing={alTerminar}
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
