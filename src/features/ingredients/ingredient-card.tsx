import { Pressable, StyleSheet, Text, View } from "react-native";

import type { IngredientListItem } from "@/contract/ingredients";
import { IconChevron, IconWarning } from "@/ui/icons";
import { colors, fontSize, radius, spacing } from "@/ui/theme";

interface Props {
  ingredient: IngredientListItem;
  onPress: () => void;
}

// Tarjeta del catálogo de ingredientes (V6).
export function IngredientCard({ ingredient, onPress }: Props) {
  const { nombre, presentacion, precioPaquete, costoUnitario, recetas } = ingredient;
  const usadoEn = recetas === 0 ? "Sin usar" : `Usado en ${recetas} ${recetas === 1 ? "receta" : "recetas"}`;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.titleRow}>
        <Text style={styles.title} numberOfLines={1}>
          {nombre}
        </Text>
        {!precioPaquete && (
          <View style={styles.noPrice}>
            <IconWarning size={fontSize.caption} />
            <Text style={styles.noPriceText}>Sin precio</Text>
          </View>
        )}
        <IconChevron />
      </View>
      <Text style={styles.detail}>
        {presentacion}
        {precioPaquete && ` · ${precioPaquete.display}`}
        {costoUnitario && ` · ${costoUnitario}`}
      </Text>
      <Text style={styles.usage}>{usadoEn}</Text>
    </Pressable>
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
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  title: { flex: 1, fontSize: fontSize.itemTitle, fontWeight: "bold", color: colors.textPrimary },
  noPrice: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  noPriceText: { fontSize: fontSize.caption, fontWeight: "600", color: colors.warning },
  detail: { fontSize: fontSize.body, color: colors.textPrimary, marginTop: spacing.xs },
  usage: { fontSize: fontSize.caption, color: colors.textSecondary, marginTop: 2 },
});
