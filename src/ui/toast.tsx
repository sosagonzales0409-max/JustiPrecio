// Toast: mensaje flotante que sube desde abajo, dura 2.5 s y desaparece.
//
// USO: montar <ToastHost /> una sola vez en el _layout raíz y llamar desde
// cualquier archivo, igual que Alert.alert:
//   Toast.show("Cambios guardados");
//   Toast.show("No se pudo guardar", "error");
import { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IconCheck, IconWarning } from "./icons";
import { colors, fontSize, radius, spacing, tabBar } from "./theme";

type ToastType = "success" | "error" | "info";

const DURACION = 2500; // ms visible
const BG: Record<ToastType, string> = {
  success: colors.success,
  error: colors.danger,
  info: colors.primary,
};

// El ToastHost montado registra aquí su función para mostrar mensajes.
let mostrar: ((mensaje: string, tipo: ToastType) => void) | null = null;

export const Toast = {
  show(mensaje: string, tipo: ToastType = "success") {
    mostrar?.(mensaje, tipo);
  },
};

export function ToastHost() {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<{ mensaje: string; tipo: ToastType } | null>(null);
  // Se crean una sola vez (useState con función); un ref no puede leerse al dibujar.
  const [opacidad] = useState(() => new Animated.Value(0));
  const [traslacion] = useState(() => new Animated.Value(20));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const ocultar = () =>
      Animated.parallel([
        Animated.timing(opacidad, { toValue: 0, duration: 250, useNativeDriver: true }),
        Animated.timing(traslacion, { toValue: 20, duration: 250, useNativeDriver: true }),
      ]).start(() => setToast(null));

    mostrar = (mensaje, tipo) => {
      // Si ya hay uno visible, se reemplaza.
      if (timer.current) clearTimeout(timer.current);
      opacidad.setValue(0);
      traslacion.setValue(20);
      setToast({ mensaje, tipo });
      Animated.parallel([
        Animated.spring(opacidad, { toValue: 1, useNativeDriver: true, speed: 20 }),
        Animated.spring(traslacion, { toValue: 0, useNativeDriver: true, speed: 20 }),
      ]).start();
      timer.current = setTimeout(ocultar, DURACION);
    };

    return () => {
      mostrar = null;
      if (timer.current) clearTimeout(timer.current);
    };
  }, [opacidad, traslacion]);

  if (!toast) return null;

  return (
    <Animated.View
      pointerEvents="none" // no intercepta toques
      accessibilityLiveRegion="polite"
      style={[
        styles.container,
        {
          bottom: tabBar.height + insets.bottom + spacing.lg,
          backgroundColor: BG[toast.tipo],
          opacity: opacidad,
          transform: [{ translateY: traslacion }],
        },
      ]}>
      <View style={styles.icon}>
        {toast.tipo === "success" ? (
          <IconCheck size={fontSize.label} />
        ) : (
          <IconWarning size={fontSize.label} color={colors.white} />
        )}
      </View>
      <Text style={styles.text} numberOfLines={2}>
        {toast.mensaje}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: spacing.xl,
    right: spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
    elevation: 12,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    zIndex: 9999,
  },
  icon: { marginRight: spacing.sm },
  text: { flex: 1, fontSize: fontSize.body, color: colors.white, fontWeight: "600" },
});
