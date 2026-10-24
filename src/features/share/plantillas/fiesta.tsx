import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";

import { fuente } from "@/ui/fuentes";
import { colors, spacing } from "@/ui/theme";

import { datosDeContacto, ICONOS_CONTACTO, type FichaProps } from "./tipos";

const ANCHO = 320;
const LOGO = 34;

// Papel picado: una tira amarilla colgada de un hilo, con la orilla de abajo
// en ondas y figuras recortadas (se ve el rosa del fondo a través).
function PapelPicado() {
  const paso = 20; // ancho de cada onda
  const ondas = Array.from({ length: ANCHO / paso }, (_, i) => i);
  return (
    <Svg width={ANCHO} height={40}>
      <Line x1={0} y1={3} x2={ANCHO} y2={3} stroke={colors.white} strokeWidth={1.5} opacity={0.7} />
      <Rect x={0} y={3} width={ANCHO} height={25} fill={colors.fiestaPicado} />
      {ondas.map((i) => (
        <Circle key={`o${i}`} cx={i * paso + paso / 2} cy={28} r={paso / 2} fill={colors.fiestaPicado} />
      ))}
      {ondas.map((i) =>
        i % 2 === 0 ? (
          <Circle key={`c${i}`} cx={i * paso + paso / 2} cy={17} r={3.5} fill={colors.fiestaFondo} />
        ) : (
          <Path key={`r${i}`} d={`M ${i * paso + paso / 2} 11 l 5 6 l -5 6 l -5 -6 z`} fill={colors.fiestaFondo} />
        ),
      )}
    </Svg>
  );
}

// Plantilla "Fiesta": rosa mexicano con papel picado, la foto como polaroid
// inclinada, el nombre en letra manuscrita y el precio en una etiqueta amarilla.
export function FichaFiesta({ ref, foto, logo, datos, mensaje, onLayout }: FichaProps) {
  const texto = mensaje.trim();
  const contacto = datosDeContacto(datos);

  return (
    <View ref={ref} collapsable={false} onLayout={onLayout} style={styles.ficha}>
      <PapelPicado />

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

      <View style={styles.polaroid}>
        <View style={styles.foto}>
          <Image source={{ uri: foto.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
        </View>
        <Text style={styles.nombre} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7}>
          {datos.nombre}
        </Text>
        <View style={styles.precio}>
          <Text style={styles.precioTexto}>{datos.precio}</Text>
          {!!datos.detalle && <Text style={styles.detalle}>{datos.detalle}</Text>}
        </View>
      </View>

      {!!texto && <Text style={styles.mensaje}>{texto}</Text>}

      {contacto.length > 0 && (
        <View style={styles.contacto}>
          {contacto.map(({ clave, valor }) => {
            const Icono = ICONOS_CONTACTO[clave];
            return (
              <View key={clave} style={styles.chip}>
                <Icono color={colors.white} size={12} />
                <Text style={styles.chipTexto}>{valor}</Text>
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
    width: ANCHO,
    alignSelf: "center",
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: colors.fiestaFondo,
    paddingBottom: 20,
  },
  negocio: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginTop: spacing.xs,
  },
  logo: { width: LOGO, height: LOGO, borderRadius: LOGO / 2, borderWidth: 2, borderColor: colors.white },
  negocioTexto: {
    flexShrink: 1,
    fontFamily: fuente.textoFuerte,
    fontSize: 16,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: colors.white,
  },
  polaroid: {
    marginTop: 18,
    marginHorizontal: 30,
    padding: 10,
    paddingBottom: 12,
    borderRadius: 6,
    backgroundColor: colors.white,
    transform: [{ rotate: "-2.5deg" }],
  },
  foto: { width: "100%", aspectRatio: 4 / 3, borderRadius: 3, overflow: "hidden" },
  nombre: {
    fontFamily: fuente.manuscrita,
    fontSize: 23,
    lineHeight: 34,
    color: colors.fiestaTinta,
    textAlign: "center",
    marginTop: spacing.xs,
  },
  precio: {
    position: "absolute",
    top: -12,
    right: -18,
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: colors.fiestaPicado,
    transform: [{ rotate: "8deg" }],
  },
  precioTexto: {
    fontFamily: fuente.textoFuerte,
    fontSize: 25,
    lineHeight: 28,
    color: colors.fiestaTinta,
    fontVariant: ["tabular-nums"],
  },
  detalle: {
    fontFamily: fuente.textoFuerte,
    fontSize: 11,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    color: colors.fiestaTinta,
  },
  mensaje: {
    fontFamily: fuente.texto,
    fontSize: 14,
    color: colors.white,
    textAlign: "center",
    marginTop: 18,
    marginHorizontal: 22,
  },
  contacto: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 6,
    marginTop: 14,
    marginHorizontal: 18,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.fiestaChip,
  },
  chipTexto: { fontFamily: fuente.texto, fontSize: 13, color: colors.white },
});
