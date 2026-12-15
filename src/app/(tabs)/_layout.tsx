import { Tabs } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ProHeaderIconButton } from "@/features/suscripcion/pro-lock";
import { HeaderIconButton } from "@/ui/header-icon-button";
import { IconCart, IconIngredients, IconPrices, IconRecipes, IconSettings } from "@/ui/icons";
import { TabButton } from "@/ui/tab-button";
import { colors, fontSize, headerIcon, spacing, tabBar } from "@/ui/theme";

const BotonAjustes = () => (
  <HeaderIconButton
    href="/ajustes"
    icon={<IconSettings size={headerIcon.size} color={headerIcon.color} />}
    accessibilityLabel="Ajustes"
  />
);

export default function TabsLayout() {
  // Android dibuja la app detrás de la barra de navegación del sistema
  // (edge-to-edge); la barra de pestañas suma ese espacio a su altura.
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        // Encabezado azul, igual que el de la pila raíz.
        headerStyle: { backgroundColor: colors.primary },
        headerTitleStyle: {
          fontSize: fontSize.heading,
          fontWeight: "bold",
          color: colors.white,
        },
        headerRight: BotonAjustes,
        sceneStyle: { backgroundColor: colors.background },
        tabBarButton: TabButton,
        // Borde fino arriba; la pestaña activa lleva fondo azul claro y su
        // ícono y texto en azul oscuro (se distingue por fondo, no solo color).
        tabBarStyle: {
          height: tabBar.height + insets.bottom,
          backgroundColor: colors.card,
          borderTopWidth: 1,
          borderTopColor: colors.cardBorder,
          elevation: 0,
        },
        // El espacio de arriba va en el ícono y no en tabBarItemStyle: ese estilo
        // envuelve al botón, y el fondo de la pestaña activa se pinta en el botón
        // (con padding en la envoltura quedaba una franja blanca arriba).
        tabBarIconStyle: { marginTop: spacing.sm },
        tabBarActiveBackgroundColor: colors.primarySoft,
        tabBarActiveTintColor: colors.primaryDark,
        tabBarInactiveTintColor: colors.placeholder,
        tabBarLabelStyle: { fontSize: tabBar.labelSize, fontWeight: "600", marginTop: spacing.xs },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: "Mis recetas",
          tabBarLabel: "Recetas",
          // Solo aquí: el Plan de compras parte de las recetas (D52).
          headerRight: () => (
            <View style={{ flexDirection: "row" }}>
              <ProHeaderIconButton
                href="/plan-compras"
                icon={<IconCart size={headerIcon.size} color={headerIcon.color} />}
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
              <ProHeaderIconButton
                href="/precios"
                icon={<IconPrices size={headerIcon.size} color={headerIcon.color} />}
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
