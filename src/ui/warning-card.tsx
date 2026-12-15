import { Pressable, StyleSheet, Text, View } from "react-native";

import { IconWarning } from "./icons";
import { colors, fontSize, radius, spacing } from "./theme";

interface Action {
  label: string;
  onPress: () => void;
  primary?: boolean; // café del aviso; si no, gris
}

interface Props {
  title: string;
  message?: string;
  actions?: Action[];
}

// Aviso con acciones: "¿Es el mismo ingrediente?" [Sí, usar ese] [No, es otro].
export function WarningCard({ title, message, actions = [] }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <IconWarning size={fontSize.caption} />
        <Text style={styles.title}>{title}</Text>
      </View>
      {!!message && <Text style={styles.message}>{message}</Text>}
      {actions.length > 0 && (
        <View style={styles.actions}>
          {actions.map((a) => (
            <Pressable
              key={a.label}
              onPress={a.onPress}
              accessibilityRole="button"
              style={({ pressed }) => [styles.button, a.primary && styles.primary, pressed && styles.pressed]}>
              <Text style={[styles.buttonLabel, a.primary && styles.primaryLabel]}>{a.label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.warningSoft,
    borderWidth: 1,
    borderColor: colors.warning,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  title: { flex: 1, fontSize: fontSize.caption, fontWeight: "bold", color: colors.warningDark },
  message: { fontSize: fontSize.caption, color: colors.textSecondary, marginTop: spacing.xs },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  button: {
    flex: 1,
    height: 40,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: radius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  primary: { backgroundColor: colors.warningDark, borderColor: colors.warningDark },
  pressed: { opacity: 0.7 },
  buttonLabel: { fontSize: fontSize.caption, fontWeight: "bold", color: colors.textPrimary },
  primaryLabel: { color: colors.white },
});
