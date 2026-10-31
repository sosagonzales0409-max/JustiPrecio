import { Link, type Href } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { headerIcon, spacing } from "./theme";

type Props = {
  icon: ReactNode;
  accessibilityLabel: string;
  badge?: ReactNode; // marca en la esquina superior derecha (ej. candado de Pro)
} & ({ href: Href; onPress?: never } | { onPress: () => void; href?: never });

// Ícono del encabezado que abre otra pantalla (Ajustes, Plan de compras…).
// Con href navega directo; con onPress decide la pantalla que lo usa.
export function HeaderIconButton({ href, onPress, icon, accessibilityLabel, badge }: Props) {
  const button = (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={{
        width: headerIcon.touch,
        height: headerIcon.touch,
        marginRight: spacing.sm,
        justifyContent: "center",
        alignItems: "center",
      }}>
      {icon}
      {badge && <View style={{ position: "absolute", top: 6, right: 4 }}>{badge}</View>}
    </Pressable>
  );
  if (!href) return button;
  return (
    <Link href={href} asChild>
      {button}
    </Link>
  );
}
