import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

import { Degradado } from "@/ui/degradado";
import { fuente } from "@/ui/fuentes";
import { colors, spacing } from "@/ui/theme";

import { datosDeContacto, ICONOS_CONTACTO, type FichaProps } from "./tipos";

const LOGO = 34;

// Plantilla "Vitrina": la foto ocupa casi toda la ficha, con el negocio arriba
// y el producto y su precio encima, como una publicación de Instagram. Abajo,
// los datos para pedir sobre azul noche.
export function FichaVitrina({ ref, foto, logo, datos, mensaje, onLayout }: FichaProps) {
  const texto = mensaje.trim();
  const contacto = datosDeContacto(datos);

  return (
    <View ref={ref} collapsable={false} onLayout={onLayout} style={styles.ficha}>
      <View style={styles.foto}>
        <Image source={{ uri: foto.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
        {/* Sombra arriba (negocio) y abajo (producto) para leer el texto sobre la foto. */}
        <Degradado
          id="vitrina"
          paradas={[
            { en: 0, color: colors.vitrinaSombra, opacidad: 0.55 },
            { en: 0.26, color: colors.vitrinaSombra, opacidad: 0 },
            { en: 0.45, color: colors.vitrinaSombra, opacidad: 0 },
            { en: 1, color: colors.vitrinaSombra, opacidad: 0.92 },
          ]}
        />

        {(!!logo || !!datos.negocio) && (
          <View style={styles.negocio}>
            {!!logo && <Image source={{ uri: logo.uri }} style={styles.logo} contentFit="cover" />}
            {!!datos.negocio && (
              <Text style={styles.negocioTexto} numberOfLines={1}>
                {datos.negocio}
              </Text>
            )}
          </View>
        )}

        <View style={styles.producto}>
          <Text style={styles.nombre} numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.7}>
            {datos.nombre}
          </Text>
          <View style={styles.precio}>
            <Text style={styles.precioTexto}>{datos.precio}</Text>
            {!!datos.detalle && <Text style={styles.detalle}>{datos.detalle}</Text>}
          </View>
          {!!texto && <Text style={styles.mensaje}>{texto}</Text>}
        </View>
      </View>

      {contacto.length > 0 && (
        <View style={styles.contacto}>
          {contacto.map(({ clave, valor }) => {
            const Icono = ICONOS_CONTACTO[clave];
            return (
              <View key={clave} style={styles.fila}>
                <View style={styles.icono}>
                  <Icono color={colors.vitrinaIcono} />
                </View>
                <Text style={styles.filaTexto}>{valor}</Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  ficha: {
    width: 320,
    alignSelf: "center",
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: colors.vitrinaFondo,
  },
  foto: { width: "100%", aspectRatio: 4 / 4.4, justifyContent: "flex-end" },
  negocio: {
    position: "absolute",
    top: 14,
    left: 14,
    right: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  logo: {
    width: LOGO,
    height: LOGO,
    borderRadius: LOGO / 2,
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.5)",
    backgroundColor: colors.white,
  },
  negocioTexto: {
    flexShrink: 1,
    fontFamily: fuente.textoFuerte,
    fontSize: 15,
    letterSpacing: 0.3,
    color: colors.white,
    textShadowColor: "rgba(0, 0, 0, 0.35)",
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 1 },
  },
  producto: { paddingHorizontal: 18, paddingBottom: 16 },
  nombre: { fontFamily: fuente.titulo, fontSize: 30, lineHeight: 32, color: colors.white, marginBottom: 10 },
  precio: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
    backgroundColor: colors.white,
    borderRadius: 999,
    paddingHorizontal: spacing.lg,
    paddingVertical: 4,
  },
  precioTexto: {
    fontFamily: fuente.textoFuerte,
    fontSize: 26,
    color: colors.vitrinaPrecio,
    fontVariant: ["tabular-nums"],
  },
  detalle: { fontFamily: fuente.texto, fontSize: 13, color: colors.vitrinaDetalle },
  mensaje: { fontFamily: fuente.texto, fontSize: 14, color: colors.white, opacity: 0.9, marginTop: 10 },
  contacto: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 18, gap: spacing.sm },
  fila: { flexDirection: "row", alignItems: "center", gap: 10 },
  icono: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: colors.vitrinaIconoFondo,
    justifyContent: "center",
    alignItems: "center",
  },
  filaTexto: { flex: 1, fontFamily: fuente.texto, fontSize: 14, color: colors.vitrinaTexto },
});
