import { Pressable, StyleSheet, Text, View } from "react-native";

import type { RecipeListItem } from "@/contract/recipes";
import { IconChevron, IconWarning } from "@/ui/icons";
import { colors, fontSize, radius, spacing } from "@/ui/theme";

interface Props {
  recipe: RecipeListItem;
  onPress?: () => void;
}

export function RecipeCard({ recipe, onPress }: Props) {
  const { nombre, venderPorPiezas, piezas, costo, precio, faltantes, precioCambio, pierde } = recipe;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${nombre}, costo ${costo.display}, precio ${precio.display}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.titleRow}>
        <Text style={styles.title} numberOfLines={1}>
          {nombre}
        </Text>
        <IconChevron />
      </View>
      <Text style={styles.subtitle}>{venderPorPiezas ? `${piezas} piezas` : "Entero"}</Text>

      <View style={styles.amounts}>
        <View>
          <Text style={styles.amountLabel}>Costo</Text>
          <Text style={styles.cost}>{costo.display}</Text>
        </View>
        <View style={styles.priceBlock}>
          <Text style={styles.amountLabel}>{venderPorPiezas ? "Precio c/u" : "Precio"}</Text>
          <Text style={[styles.price, pierde && styles.pricePierde]}>{precio.display}</Text>
        </View>
      </View>

      {faltantes.length > 0 && <Warning text={`Falta precio: ${faltantes.join(", ")}`} />}
      {precioCambio && <Warning text="Precio de insumo cambió" />}
      {pierde && <Warning text="Pierdes dinero con tu precio" danger />}
    </Pressable>
  );
}

function Warning({ text, danger }: { text: string; danger?: boolean }) {
  const color = danger ? colors.danger : colors.warning;
  return (
    <View style={styles.warning}>
      <IconWarning color={color} />
      <Text style={[styles.warningText, { color }]} numberOfLines={2}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.07,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  pressed: { opacity: 0.7 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { flex: 1, fontSize: fontSize.itemTitle, fontWeight: "bold", color: colors.textPrimary },
  subtitle: { fontSize: fontSize.caption, color: colors.textSecondary, marginTop: 2 },
  amounts: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    marginTop: spacing.sm,
  },
  amountLabel: { fontSize: fontSize.caption, color: colors.textSecondary },
  cost: {
    fontSize: fontSize.body,
    fontWeight: "600",
    color: colors.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  priceBlock: { alignItems: "flex-end" },
  price: {
    fontSize: fontSize.itemTitle,
    fontWeight: "bold",
    color: colors.success,
    fontVariant: ["tabular-nums"],
  },
  pricePierde: { color: colors.danger },
  warning: { flexDirection: "row", alignItems: "center", gap: spacing.xs, marginTop: spacing.sm },
  warningText: { flex: 1, fontSize: fontSize.caption, fontWeight: "600", color: colors.warning },
});
