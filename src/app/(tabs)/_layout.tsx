import { Tabs } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HeaderIconButton } from "@/ui/header-icon-button";
import { IconCart, IconIngredients, IconPrices, IconRecipes, IconSettings } from "@/ui/icons";
import { TabButton } from "@/ui/tab-button";
import { colors, fontSize, headerIcon, spacing, tabBar } from "@/ui/theme";

const BotonAjustes = () => (
  <HeaderIconButton href="/ajustes" icon={<IconSettings size={headerIcon.size} />} accessibilityLabel="Ajustes" />
);

export default function TabsLayout() {
  // Android dibuja la app detrás de la barra de navegación del sistema
  // (edge-to-edge); la barra de pestañas suma ese espacio a su altura.
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.card },
        headerTitleStyle: {
          fontSize: fontSize.heading,
          fontWeight: "bold",
          color: colors.textPrimary,
        },
        headerRight: BotonAjustes,
        sceneStyle: { backgroundColor: colors.background },
        tabBarButton: TabButton,
        tabBarStyle: { height: tabBar.height + insets.bottom },
        tabBarActiveBackgroundColor: colors.tabActive,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarIconStyle: { marginTop: spacing.xs },
        tabBarLabelStyle: {
          fontSize: fontSize.label,
          fontWeight: "bold",
          color: colors.textPrimary,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: "Mis recetas",
          tabBarLabel: "Recetas",
          // Solo aquí: el Plan de compras parte de las recetas (D52).
          headerRight: () => (
            <View style={{ flexDirection: "row" }}>
              <HeaderIconButton
                href="/plan-compras"
                icon={<IconCart size={headerIcon.size} />}
                accessibilityLabel="Lista del súper"
              />
              <BotonAjustes />
            </View>
          ),
          tabBarIcon: ({ color }) => <IconRecipes color={color} size={tabBar.iconSize} />,
        }}
      />
      <Tabs.Screen
        name="ingredientes"
        options={{
          title: "Ingredientes",
          // Actualizar precios rápido (D55), por ejemplo al volver del súper.
          headerRight: () => (
            <View style={{ flexDirection: "row" }}>
              <HeaderIconButton
                href="/precios"
                icon={<IconPrices size={headerIcon.size} />}
                accessibilityLabel="Actualizar precios"
              />
              <BotonAjustes />
            </View>
          ),
          tabBarIcon: ({ color }) => <IconIngredients color={color} size={tabBar.iconSize} />,
        }}
      />
    </Tabs>
  );
}
