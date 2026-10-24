import { Link, type Href } from "expo-router";
import type { ReactNode } from "react";
import { Pressable } from "react-native";

import { headerIcon, spacing } from "./theme";

interface Props {
  href: Href;
  icon: ReactNode;
  accessibilityLabel: string;
}

// Ícono del encabezado que abre otra pantalla (Ajustes, Plan de compras…).
export function HeaderIconButton({ href, icon, accessibilityLabel }: Props) {
  return (
    <Link href={href} asChild>
      <Pressable
        hitSlop={8}
        accessibilityLabel={accessibilityLabel}
        style={{
          width: headerIcon.touch,
          height: headerIcon.touch,
          marginRight: spacing.sm,
          justifyContent: "center",
          alignItems: "center",
        }}>
        {icon}
      </Pressable>
    </Link>
  );
}
