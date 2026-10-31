// La puerta de Pro: todo lo que es de pago pasa por requirePro().
import { Alert } from "react-native";
import RevenueCatUI, { PAYWALL_RESULT } from "react-native-purchases-ui";

import { FREE_RECIPE_LIMIT } from "@/contract/recipes";
import { Toast } from "@/ui/toast";

import { proStatusStore } from "./revenuecat";

// true si ya es Pro o si compra/restaura en el paywall; false si lo cierra.
// Se usa presentPaywall (no presentPaywallIfNeeded) para respetar el
// interruptor de desarrollo.
export async function requirePro(): Promise<boolean> {
  if (proStatusStore.getSnapshot().isPro) return true;
  try {
    const result = await RevenueCatUI.presentPaywall();
    return result === PAYWALL_RESULT.PURCHASED || result === PAYWALL_RESULT.RESTORED;
  } catch (error) {
    console.error("presentPaywall", error);
    Toast.show("No se pudo abrir Pro. Revisa tu internet.", "error");
    return false;
  }
}

// Aviso al llegar al límite de recetas; si se hace Pro, sigue con onUnlocked.
export function showRecipeLimit(onUnlocked: () => void) {
  Alert.alert(`Llegaste a ${FREE_RECIPE_LIMIT} recetas`, "Hazte Pro para tener más.", [
    { text: "Ahora no", style: "cancel" },
    {
      text: "Hazte Pro",
      onPress: async () => {
        if (await requirePro()) onUnlocked();
      },
    },
  ]);
}
