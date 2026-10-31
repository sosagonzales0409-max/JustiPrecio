import * as Clipboard from "expo-clipboard";
import { useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Purchases from "react-native-purchases";
import RevenueCatUI from "react-native-purchases-ui";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FREE_RECIPE_LIMIT } from "@/contract/recipes";
import { requirePro } from "@/features/suscripcion/paywall";
import { handleCustomerInfo, PRO_ENTITLEMENT_ID } from "@/features/suscripcion/revenuecat";
import { usePro } from "@/features/suscripcion/use-pro";
import { ListRow } from "@/ui/list-row";
import { colors, fontSize, radius, spacing } from "@/ui/theme";
import { Toast } from "@/ui/toast";

// Tu suscripción: plan actual, comprar, restaurar, administrar e ID para soporte.
export default function SuscripcionScreen() {
  const insets = useSafeAreaInsets();
  const { isPro, isLoading, expirationDate, willRenew } = usePro();
  const [isRestoring, setIsRestoring] = useState(false);

  // Busca en Google Play compras de esta cuenta (otro teléfono, reinstalación).
  const restorePurchases = async () => {
    if (isRestoring) return;
    setIsRestoring(true);
    try {
      const customerInfo = await Purchases.restorePurchases();
      handleCustomerInfo(customerInfo);
      const restored = PRO_ENTITLEMENT_ID in customerInfo.entitlements.active;
      Toast.show(restored ? "Ya eres Pro" : "No encontramos compras", restored ? "success" : "info");
    } catch (error) {
      console.error("restorePurchases", error);
      Toast.show("No se pudo revisar. Revisa tu internet.", "error");
    } finally {
      setIsRestoring(false);
    }
  };

  // Customer Center de RevenueCat; si no está disponible, la pantalla de Google Play.
  const manageSubscription = async () => {
    try {
      await RevenueCatUI.presentCustomerCenter();
    } catch (error) {
      console.error("presentCustomerCenter", error);
      try {
        await Purchases.showManageSubscriptions();
      } catch (fallbackError) {
        console.error("showManageSubscriptions", fallbackError);
        Toast.show("No se pudo abrir. Revisa tu internet.", "error");
      }
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: spacing.xl + insets.bottom }]}>
      <View style={styles.card}>
        <View style={styles.status}>
          <Text style={styles.plan}>{isLoading ? "Revisando…" : isPro ? "JustiPrecio Pro" : "Plan gratis"}</Text>
          <Text style={styles.detail}>{statusDetail(isPro, expirationDate, willRenew)}</Text>
        </View>
        <View style={styles.divider} />
        {isPro ? (
          <ListRow label="Administrar suscripción" onPress={manageSubscription} />
        ) : (
          <>
            <ListRow label="Hazte Pro" hint="Recetas ilimitadas, Lista del súper y más" onPress={requirePro} />
            <View style={styles.divider} />
            <ListRow label={isRestoring ? "Revisando…" : "Restaurar compras"} onPress={restorePurchases} />
          </>
        )}
      </View>

      <Text style={styles.section}>Soporte</Text>
      <SupportIdCard />
    </ScrollView>
  );
}

// Segunda línea del plan: lo que incluye el gratis o cuándo vence Pro.
function statusDetail(isPro: boolean, expirationDate: string | null, willRenew: boolean) {
  if (!isPro) return `Hasta ${FREE_RECIPE_LIMIT} recetas`;
  if (!expirationDate) return "Activo";
  const date = new Date(expirationDate).toLocaleDateString("es-MX", { day: "numeric", month: "short" });
  return willRenew ? `Se renueva el ${date}` : `Termina el ${date}`;
}

// ID anónimo que RevenueCat le da a este teléfono. Sirve para regalar Pro
// desde el panel ("Grant"). No se muestra: solo se copia para mandarlo.
function SupportIdCard() {
  const [appUserId, setAppUserId] = useState<string | null>(null);

  useEffect(() => {
    Purchases.getAppUserID()
      .then(setAppUserId)
      .catch((error) => console.error("getAppUserID", error));
  }, []);

  const copySupportId = async () => {
    if (!appUserId) return;
    await Clipboard.setStringAsync(appUserId);
    // Android 13+ ya avisa solo que se copió; antes no.
    if (Platform.OS !== "android" || Platform.Version < 33) Toast.show("ID copiado");
  };

  return (
    <View style={[styles.card, styles.supportRow]}>
      <View style={styles.supportTexts}>
        <Text style={styles.supportLabel}>ID para soporte</Text>
        <Text style={styles.detail}>Cópialo si soporte te lo pide</Text>
      </View>
      <Pressable
        onPress={copySupportId}
        disabled={!appUserId}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Copiar ID para soporte"
        style={({ pressed }) => [styles.copyButton, (pressed || !appUserId) && styles.pressed]}>
        <Text style={styles.copyLabel}>Copiar</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg },
  card: { backgroundColor: colors.card, borderRadius: radius.md },
  status: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  plan: { fontSize: fontSize.itemTitle, fontWeight: "bold", color: colors.textPrimary },
  detail: { fontSize: fontSize.caption, color: colors.textSecondary },
  divider: { height: 1, backgroundColor: colors.border, marginHorizontal: spacing.lg },
  section: {
    fontSize: fontSize.caption,
    fontWeight: "bold",
    color: colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  supportRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  supportTexts: { flex: 1, marginRight: spacing.md },
  supportLabel: { fontSize: fontSize.body, color: colors.textPrimary },
  copyButton: { paddingVertical: spacing.xs, paddingHorizontal: spacing.sm },
  copyLabel: { fontSize: fontSize.label, fontWeight: "bold", color: colors.primary },
  pressed: { opacity: 0.6 },
});
