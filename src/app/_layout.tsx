import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fontSize } from '@/ui/theme';
import { ToastHost } from '@/ui/toast';

// Caché de datos por pantalla (TanStack Query). Una sola para toda la app.
const queryClient = new QueryClient();

export default function RootLayout() {
  // La app se dibuja detrás de la barra de estado; este bloque pinta esa zona
  // (su altura varía por teléfono, por eso se usa insets.top).
  const insets = useSafeAreaInsets();

  return (
    <QueryClientProvider client={queryClient}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.card },
          headerTitleStyle: { fontSize: fontSize.heading, fontWeight: 'bold', color: colors.textPrimary },
          headerTintColor: colors.primary,
          contentStyle: { backgroundColor: colors.background },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="ajustes" options={{ title: 'Ajustes' }} />
      </Stack>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: insets.top,
          backgroundColor: colors.statusBar,
        }}
      />
      <ToastHost />
      <StatusBar style="light" />
    </QueryClientProvider>
  );
}
