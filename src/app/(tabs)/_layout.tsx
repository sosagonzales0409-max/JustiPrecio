import { Link, Tabs } from "expo-router";
import { Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IconIngredients, IconRecipes, IconSettings } from "@/ui/icons";
import { TabButton } from "@/ui/tab-button";
import { colors, fontSize, headerIcon, spacing, tabBar } from "@/ui/theme";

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
        headerRight: () => (
          <Link href="/ajustes" asChild>
            <Pressable
              hitSlop={8}
              accessibilityLabel="Ajustes"
              style={{
                width: headerIcon.touch,
                height: headerIcon.touch,
                marginRight: spacing.sm,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <IconSettings size={headerIcon.size} />
            </Pressable>
          </Link>
        ),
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
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Mis recetas",
          tabBarLabel: "Recetas",
          tabBarIcon: ({ color }) => (
            <IconRecipes color={color} size={tabBar.iconSize} />
          ),
        }}
      />
      <Tabs.Screen
        name="ingredientes"
        options={{
          title: "Ingredientes",
          tabBarIcon: ({ color }) => (
            <IconIngredients color={color} size={tabBar.iconSize} />
          ),
        }}
      />
    </Tabs>
  );
}
