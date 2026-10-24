import type { ErrorBoundaryProps } from "expo-router";
import { View } from "react-native";

import { EmptyState } from "./empty-state";
import { PrimaryButton } from "./primary-button";
import { colors } from "./theme";

// Si una pantalla truena al dibujarse, Expo Router muestra esto en lugar de
// dejar la app en blanco. Se exporta desde src/app/_layout.tsx.
export function ErrorPantalla({ retry }: ErrorBoundaryProps) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <EmptyState
        title="Algo salió mal"
        message="Tus datos están a salvo."
        action={<PrimaryButton label="Reintentar" onPress={retry} />}
      />
    </View>
  );
}
