import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useMigrations } from "drizzle-orm/expo-sqlite/migrator";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Text, View } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { db, guardarVersionEsquema, migraciones } from "@/db/client";
import { limpiarTemporales } from "@/db/respaldo";
import { configureRevenueCat } from "@/features/suscripcion/revenuecat";
import { HeaderBackButton } from "@/ui/header-back-button";
import { colors, fontSize } from "@/ui/theme";
import { ToastHost } from "@/ui/toast";

// Pantalla amable si algo truena en cualquier ruta (Expo Router la usa sola).
export { ErrorPantalla as ErrorBoundary } from "@/ui/error-boundary";

// Caché de datos por pantalla (TanStack Query). Una sola para toda la app.
const queryClient = new QueryClient();

export default function RootLayout() {
  // La app se dibuja detrás de la barra de estado; este bloque la pinta del
  // azul del encabezado (su altura varía por teléfono, por eso insets.top).
  const insets = useSafeAreaInsets();
  // Crea o actualiza las tablas antes de mostrar cualquier pantalla.
  const { success, error } = useMigrations(db, migraciones);

  // Suscripción Pro: se conecta una vez al abrir la app.
  useEffect(() => {
    configureRevenueCat();
  }, []);

  // Ya migrada: se anota la versión (viaja en los respaldos) y se borran
  // archivos temporales de respaldos anteriores.
  useEffect(() => {
    if (!success) return;
    guardarVersionEsquema();
    limpiarTemporales();
  }, [success]);

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: "center", padding: 24, backgroundColor: colors.background }}>
        <Text style={{ fontSize: fontSize.body, color: colors.textPrimary, textAlign: "center" }}>
          No se pudo abrir tus datos. Cierra y vuelve a abrir la app.
        </Text>
      </View>
    );
  }

  if (!success) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      {/* Avisa a los KeyboardAwareScrollView dónde está el teclado. La app se dibuja
          detrás de ambas barras del sistema (edge-to-edge), por eso las dos en true. */}
      <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
        <Stack
          screenOptions={{
            // Encabezado azul en todas las pantallas (ajuste visual de LudyShop).
            headerStyle: { backgroundColor: colors.primary },
            headerTitleStyle: { fontSize: fontSize.heading, fontWeight: "bold", color: colors.white },
            headerTintColor: colors.white,
            headerLeft: ({ canGoBack }) => (canGoBack ? <HeaderBackButton /> : null),
            contentStyle: { backgroundColor: colors.background },
          }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="ajustes" options={{ title: "Ajustes" }} />
          <Stack.Screen name="negocio" options={{ title: "Mi negocio" }} />
          <Stack.Screen name="plan-compras" options={{ title: "Lista del súper" }} />
          <Stack.Screen name="precios" options={{ title: "Actualizar precios" }} />
          <Stack.Screen name="suscripcion" options={{ title: "Tu suscripción" }} />
          <Stack.Screen name="bienvenida" options={{ headerShown: false, animation: "fade" }} />
        </Stack>
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: insets.top,
            backgroundColor: colors.primary,
          }}
        />
        <ToastHost />
        <StatusBar style="light" />
      </KeyboardProvider>
    </QueryClientProvider>
  );
}
