import { useMutation, useQuery } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { shareAsync } from "expo-sharing";
import { useRef, useState } from "react";
import { ActivityIndicator, PixelRatio, StyleSheet, Switch, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { captureRef } from "react-native-view-shot";

import { api, queryKeys } from "@/api";
import { PLANTILLAS_FICHA, type PlantillaFicha, type ShareCard } from "@/contract/share";
import { useFotoReceta, useLogo } from "@/features/photo/use-foto-receta";
import { PLANTILLA_GRATIS, PLANTILLAS } from "@/features/share/plantillas";
import { requirePro } from "@/features/suscripcion/paywall";
import { ProLockBadge } from "@/features/suscripcion/pro-lock";
import { usePro } from "@/features/suscripcion/use-pro";
import { Chip } from "@/ui/chip";
import { Degradado } from "@/ui/degradado";
import { FUENTES } from "@/ui/fuentes";
import { EmptyState } from "@/ui/empty-state";
import { IconShare } from "@/ui/icons";
import { PrimaryButton } from "@/ui/primary-button";
import { TextField } from "@/ui/text-field";
import { colors, fontSize, radius, spacing } from "@/ui/theme";
import { Toast } from "@/ui/toast";

// Ancho en píxeles de la imagen que se manda: nítida en WhatsApp.
const ANCHO_IMAGEN = 1080;

// Datos opcionales de la ficha, en el orden de "Qué incluir".
type Opcional = "detalle" | "negocio" | "contacto" | "redesSociales" | "zonaEntrega" | "horario";
const OPCIONES: { campo: Opcional; label: string; falta?: string }[] = [
  { campo: "detalle", label: "Decir que es por pieza" },
  { campo: "negocio", label: "Nombre del negocio", falta: "nombre del negocio" },
  { campo: "contacto", label: "WhatsApp o teléfono", falta: "WhatsApp o teléfono" },
  { campo: "redesSociales", label: "Redes sociales", falta: "redes sociales" },
  { campo: "zonaEntrega", label: "Zona de entrega", falta: "zona de entrega" },
  { campo: "horario", label: "Días y horario", falta: "horario" },
];

const irAMiNegocio = () => router.push("/negocio");

// Compartir (V11): la ficha tipo anuncio, qué incluir y botón Compartir.
export default function CompartirScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { isPro } = usePro();
  const { foto, cargando } = useFotoReceta(id);
  const logo = useLogo();
  // Las letras de las fichas solo se usan aquí: se cargan al entrar (la primera
  // vez tarda un instante; después ya están). Si fallan, va la letra del sistema.
  const [fuentesCargadas, errorFuentes] = useFonts(FUENTES);
  // Sin reintentos: si falta un precio, el error no se arregla solo.
  const ficha = useQuery({ queryKey: queryKeys.shareCard(id), queryFn: () => api.getShareCard(id), retry: false });

  // Todo lo que exista se incluye; aquí se guarda lo que se apagó.
  const [apagados, setApagados] = useState<Set<Opcional | "logo">>(new Set());
  const [mensaje, setMensaje] = useState("");
  // null = la que se recuerda en "Mi negocio".
  const [plantillaElegida, setPlantillaElegida] = useState<PlantillaFicha | null>(null);
  const recordarPlantilla = useMutation({ mutationFn: (p: PlantillaFicha) => api.saveShareTemplate(p) });
  const [enviando, setEnviando] = useState(false);
  const fichaRef = useRef<View>(null);
  const [tamano, setTamano] = useState<{ ancho: number; alto: number } | null>(null);

  if (ficha.isPending || cargando || logo.cargando || (!fuentesCargadas && !errorFuentes)) {
    return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  }
  if (!ficha.data || !foto) {
    return (
      <>
        <Stack.Screen options={{ title: "Compartir" }} />
        <EmptyState
          title="No se puede compartir"
          message={ficha.error?.message ?? "Agrega la foto del producto desde su receta."}
        />
      </>
    );
  }

  const datos = ficha.data;
  const bloqueada = (p: PlantillaFicha) => PLANTILLAS[p].isPro && !isPro;
  // Sin Pro, la recordada (si es de Pro) cambia a la gratis; no se borra.
  const recordada = bloqueada(datos.plantilla) ? PLANTILLA_GRATIS : datos.plantilla;
  const plantilla = plantillaElegida && !bloqueada(plantillaElegida) ? plantillaElegida : recordada;
  const { Ficha } = PLANTILLAS[plantilla];
  const elegirPlantilla = async (p: PlantillaFicha) => {
    if (bloqueada(p) && !(await requirePro())) return;
    setPlantillaElegida(p);
    recordarPlantilla.mutate(p);
  };
  const incluye = (campo: Opcional | "logo") => !apagados.has(campo);
  const cambiar = (campo: Opcional | "logo", valor: boolean) =>
    setApagados((prev) => {
      const nuevos = new Set(prev);
      if (valor) nuevos.delete(campo);
      else nuevos.add(campo);
      return nuevos;
    });

  // Lo que se manda: lo apagado llega en null.
  const visibles: ShareCard = { ...datos };
  for (const { campo } of OPCIONES) if (!incluye(campo)) visibles[campo] = null;

  const disponibles = OPCIONES.filter((o) => !!datos[o.campo]);
  // Lo que falta personalizar en "Mi negocio" para poder incluirlo.
  const delNegocio = OPCIONES.filter((o) => o.falta);
  const faltan = [...(logo.foto ? [] : ["logo"]), ...delNegocio.filter((o) => !datos[o.campo]).map((o) => o.falta!)];
  const sinNada = faltan.length === delNegocio.length + 1; // ni logo ni ningún dato

  // Captura la ficha como imagen y abre el menú del sistema (WhatsApp, etc.).
  const enviar = async () => {
    if (enviando || !tamano) return;
    setEnviando(true);
    try {
      // captureRef mide en puntos de pantalla: se divide entre la densidad.
      const ancho = ANCHO_IMAGEN / PixelRatio.get();
      const uri = await captureRef(fichaRef, {
        format: "jpg",
        quality: 0.9,
        result: "tmpfile",
        width: ancho,
        height: (ancho * tamano.alto) / tamano.ancho,
      });
      await shareAsync(uri, { mimeType: "image/jpeg", dialogTitle: "Compartir" });
    } catch {
      Toast.show("No se pudo compartir", "error");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: "Compartir" }} />
      <Degradado
        id="fondo-compartir"
        paradas={[
          { en: 0, color: colors.fondoCompartir },
          { en: 1, color: colors.background },
        ]}
      />
      <KeyboardAwareScrollView
        bottomOffset={spacing.lg}
        contentContainerStyle={[styles.content, { paddingBottom: spacing.xl + insets.bottom }]}
        keyboardShouldPersistTaps="handled">
        {/* Con una sola plantilla no hay nada que elegir. */}
        {PLANTILLAS_FICHA.length > 1 && (
          <View style={styles.plantillas}>
            {PLANTILLAS_FICHA.map((p) => (
              <Chip
                key={p}
                label={PLANTILLAS[p].nombre}
                selected={p === plantilla}
                onPress={() => elegirPlantilla(p)}
                icon={bloqueada(p) ? <ProLockBadge /> : undefined}
                accessibilityLabel={bloqueada(p) ? `${PLANTILLAS[p].nombre}, Pro` : undefined}
              />
            ))}
          </View>
        )}
        <View style={styles.sombra}>
          <Ficha
            ref={fichaRef}
            foto={foto}
            logo={incluye("logo") ? logo.foto : null}
            datos={visibles}
            mensaje={mensaje}
            onLayout={(e) => setTamano({ ancho: e.nativeEvent.layout.width, alto: e.nativeEvent.layout.height })}
          />
        </View>

        <PrimaryButton
          label={enviando ? "Preparando…" : "Compartir"}
          icon={<IconShare />}
          onPress={enviar}
          style={styles.button}
        />

        <Text style={styles.sectionTitle}>
          Qué incluir
          {!sinNada && faltan.length > 0 && (
            <Text style={styles.link} onPress={irAMiNegocio}>
              {"  "}({faltan.length === 1 ? `agrega tu ${faltan[0]}` : "completa tu negocio"})
            </Text>
          )}
        </Text>
        <View style={styles.card}>
          {!!logo.foto && <Opcion label="Logo" value={incluye("logo")} onChange={(v) => cambiar("logo", v)} />}
          {disponibles.map((o) => (
            <Opcion key={o.campo} label={o.label} value={incluye(o.campo)} onChange={(v) => cambiar(o.campo, v)} />
          ))}
          {sinNada && (
            <Text style={[styles.hint, styles.link]} onPress={irAMiNegocio}>
              Para incluir más datos, personaliza tu negocio
            </Text>
          )}
          <TextField
            label="Mensaje (opcional)"
            placeholder="Ej. Pedidos con 2 días de anticipación"
            value={mensaje}
            onChangeText={setMensaje}
            maxLength={120}
          />
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

function Opcion({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.opcion}>
      <Text style={styles.opcionLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.chipInactive, true: colors.primary }}
        thumbColor={colors.white}
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loading: { flex: 1 },
  content: { padding: spacing.lg },
  plantillas: { flexDirection: "row", justifyContent: "center", gap: spacing.xs, marginBottom: spacing.lg },
  // La sombra va en un View aparte: la ficha recorta sus esquinas (overflow hidden).
  sombra: {
    alignSelf: "center",
    borderRadius: 22,
    backgroundColor: colors.card,
    elevation: 8,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  button: { marginTop: spacing.xl },
  sectionTitle: {
    fontSize: fontSize.label,
    fontWeight: "bold",
    color: colors.textPrimary,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  link: { fontSize: fontSize.caption, fontWeight: "normal", color: colors.primary },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.lg, paddingTop: spacing.sm },
  opcion: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: spacing.xs },
  opcionLabel: { flex: 1, fontSize: fontSize.body, color: colors.textPrimary },
  hint: { marginTop: spacing.sm },
});
