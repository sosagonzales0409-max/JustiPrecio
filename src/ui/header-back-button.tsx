import { router } from "expo-router";
import { Pressable } from "react-native";

import { IconBack } from "./icons";
import { headerIcon, spacing } from "./theme";

// Atrás del encabezado: "<" igual en todas las pantallas (Android trae una flecha).
// router.back() respeta usePreventRemove (¿Descartar cambios?, pasos del asistente).
export function HeaderBackButton() {
  return (
    <Pressable
      onPress={() => router.back()}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Atrás"
      style={{
        width: headerIcon.touch,
        height: headerIcon.touch,
        marginLeft: -spacing.sm,
        justifyContent: "center",
        alignItems: "center",
      }}>
      <IconBack size={headerIcon.size} color={headerIcon.color} />
    </Pressable>
  );
}
