import type { BottomTabBarButtonProps } from "expo-router/tabs";
import { PlatformPressable } from "expo-router/react-navigation";

// Botón de pestaña sin el efecto "ripple" de Android (el oscurecimiento al
// mantener presionado). El botón por defecto trae android_ripple; aquí el
// color del ripple es transparente y la opacidad al presionar se queda en 1.
export function TabButton(props: BottomTabBarButtonProps) {
  return <PlatformPressable {...props} pressColor="transparent" pressOpacity={1} />;
}
