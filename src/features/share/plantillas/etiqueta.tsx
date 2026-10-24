import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, Line, Pattern, Polygon, Rect } from "react-native-svg";

import { fuente } from "@/ui/fuentes";
import { colors, spacing } from "@/ui/theme";

import { datosDeContacto, ICONOS_CONTACTO, type FichaProps } from "./tipos";

const SELLO = 92;
const LOGO = 40;

// Puntitos claros y oscuros que imitan la fibra del papel kraft.
function TexturaKraft() {
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <Pattern id="kraft" width={11} height={11} patternUnits="userSpaceOnUse">
          <Circle cx={2} cy={2} r={0.8} fill={colors.white} opacity={0.12} />
          <Circle cx={7} cy={8} r={0.8} fill={colors.etiquetaTinta} opacity={0.08} />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#kraft)" />
    </Svg>
  );
}

function LineaPunteada() {
  return (
    <Svg height={2} width="100%">
      <Line
        x1={0}
        y1={1}
        x2="100%"
        y2={1}
        stroke={colors.etiquetaTinta}
        strokeWidth={2}
        strokeDasharray="5 4"
        opacity={0.4}
      />
    </Svg>
  );
}

// Sello dentado (24 picos) para el precio.
const PUNTOS_SELLO = Array.from({ length: 48 }, (_, i) => {
  const angulo = (i / 48) * Math.PI * 2;
  const r = (i % 2 === 0 ? 1 : 0.88) * (SELLO / 2);
  return `${SELLO / 2 + r * Math.sin(angulo)},${SELLO / 2 - r * Math.cos(angulo)}`;
}).join(" ");

// Plantilla "Etiqueta de panadería": papel kraft con borde punteado, letras
// gruesas y el precio en un sello rojo, como la etiqueta de una caja de pan.
export function FichaEtiqueta({ ref, foto, logo, datos, mensaje, onLayout }: FichaProps) {
  const texto = mensaje.trim();
  const contacto = datosDeContacto(datos);

  return (
    <View ref={ref} collapsable={false} onLayout={onLayout} style={styles.ficha}>
      <TexturaKraft />
      <View style={styles.marco}>
        {(!!logo || !!datos.negocio) && (
          <View style={styles.negocio}>
            {!!logo && (
              <View style={styles.anillo}>
                <Image source={{ uri: logo.uri }} style={styles.logo} contentFit="cover" />
              </View>
            )}
            {!!datos.negocio && (
              <View style={styles.negocioTextos}>
                <Text style={styles.negocioTexto} numberOfLines={2}>
                  {datos.negocio}
                </Text>
                <Text style={styles.lema}>Hecho en casa</Text>
              </View>
            )}
          </View>
        )}

        <View style={styles.foto}>
          <Image source={{ uri: foto.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
        </View>

        <View style={styles.producto}>
          <Text style={styles.nombre} numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.7}>
            {datos.nombre}
          </Text>
          <View style={styles.sello}>
            <Svg width={SELLO} height={SELLO} style={StyleSheet.absoluteFill}>
              <Polygon points={PUNTOS_SELLO} fill={colors.etiquetaSello} />
            </Svg>
            <Text style={styles.precioTexto} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
              {datos.precio}
            </Text>
            {!!datos.detalle && <Text style={styles.detalle}>{datos.detalle}</Text>}
          </View>
        </View>

        {!!texto && <Text style={styles.mensaje}>{texto}</Text>}

        {contacto.length > 0 && (
          <>
            <View style={styles.separador}>
              <LineaPunteada />
            </View>
            <View style={styles.contacto}>
              {contacto.map(({ clave, valor }) => {
                const Icono = ICONOS_CONTACTO[clave];
                return (
                  <View key={clave} style={styles.dato}>
                    <Icono color={colors.etiquetaTinta} size={12} />
                    <Text style={styles.datoTexto}>{valor}</Text>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ficha: {
    width: 320,
    alignSelf: "center",
    borderRadius: 18,
    overflow: "hidden",
    padding: spacing.lg,
    backgroundColor: colors.etiquetaKraft,
  },
  marco: {
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "rgba(43, 26, 14, 0.55)",
    borderRadius: 12,
    padding: 14,
  },
  negocio: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: spacing.md },
  // Doble aro: tinta, kraft y la imagen.
  anillo: { padding: 2, borderRadius: LOGO, borderWidth: 2, borderColor: colors.etiquetaTinta },
  logo: { width: LOGO, height: LOGO, borderRadius: LOGO / 2 },
  negocioTextos: { flex: 1 },
  negocioTexto: {
    fontFamily: fuente.rotulo,
    fontSize: 20,
    lineHeight: 24,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: colors.etiquetaTinta,
  },
  lema: {
    fontFamily: fuente.etiquetaFuerte,
    fontSize: 11,
    letterSpacing: 2,
    textTransform: "uppercase",
    color: colors.etiquetaTinta,
    opacity: 0.75,
  },
  foto: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: 8,
    borderWidth: 4,
    borderColor: colors.etiquetaPapel,
    overflow: "hidden",
  },
  producto: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.md },
  nombre: {
    flex: 1,
    fontFamily: fuente.rotulo,
    fontSize: 27,
    lineHeight: 30,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    color: colors.etiquetaTinta,
  },
  sello: { width: SELLO, height: SELLO, justifyContent: "center", alignItems: "center", paddingHorizontal: 14 },
  precioTexto: {
    fontFamily: fuente.rotulo,
    fontSize: 25,
    lineHeight: 30,
    color: colors.etiquetaPapel,
    fontVariant: ["tabular-nums"],
  },
  detalle: {
    fontFamily: fuente.etiquetaFuerte,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: colors.etiquetaPapel,
  },
  mensaje: { fontFamily: fuente.etiqueta, fontSize: 14, color: colors.etiquetaTinta, marginTop: 10 },
  separador: { marginTop: spacing.md, marginBottom: 10 },
  contacto: { flexDirection: "row", flexWrap: "wrap", rowGap: 6 },
  dato: { width: "50%", flexDirection: "row", alignItems: "center", gap: 5, paddingRight: 6 },
  datoTexto: { flex: 1, fontFamily: fuente.etiquetaFuerte, fontSize: 12.5, color: colors.etiquetaTinta },
});
