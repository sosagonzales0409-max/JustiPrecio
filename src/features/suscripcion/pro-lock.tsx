import { router, type Href } from "expo-router";
import type { ReactNode } from "react";
import { View } from "react-native";

import { HeaderIconButton } from "@/ui/header-icon-button";
import { IconLock } from "@/ui/icons";
import { colors } from "@/ui/theme";

import { requirePro } from "./paywall";
import { usePro } from "./use-pro";

// Candado pequeño: avisa que es de Pro antes de tocar.
export function ProLockBadge() {
  return (
    <View
      style={{
        width: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: colors.primary,
        justifyContent: "center",
        alignItems: "center",
      }}>
      <IconLock />
    </View>
  );
}

interface Props {
  href: Href;
  icon: ReactNode;
  accessibilityLabel: string;
}

// Ícono del encabezado de una función Pro: con Pro navega directo; sin Pro
// lleva candado y primero abre el paywall.
export function ProHeaderIconButton({ href, icon, accessibilityLabel }: Props) {
  const { isPro } = usePro();
  if (isPro) return <HeaderIconButton href={href} icon={icon} accessibilityLabel={accessibilityLabel} />;
  return (
    <HeaderIconButton
      icon={icon}
      accessibilityLabel={`${accessibilityLabel}, Pro`}
      badge={<ProLockBadge />}
      onPress={async () => {
        if (await requirePro()) router.push(href);
      }}
    />
  );
}
