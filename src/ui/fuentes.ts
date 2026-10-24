// Tipos de letra de las fichas de Compartir (Google Fonts). Se cargan al entrar
// a Compartir (src/app/receta/compartir/[id].tsx), no al abrir la app, para no
// retrasar el arranque. Con un fontFamily propio no se usa fontWeight:
// cada grosor es su propia fuente.
//
// Se importa cada grosor por su ruta (".../700Bold"): desde la raíz del paquete
// entrarían a la app todos sus grosores (~11 MB entre las cinco familias).
import { Anton_400Regular } from "@expo-google-fonts/anton/400Regular";
import { Archivo_500Medium } from "@expo-google-fonts/archivo/500Medium";
import { Archivo_700Bold } from "@expo-google-fonts/archivo/700Bold";
import { Fraunces_800ExtraBold } from "@expo-google-fonts/fraunces/800ExtraBold";
import { Nunito_700Bold } from "@expo-google-fonts/nunito/700Bold";
import { Nunito_800ExtraBold } from "@expo-google-fonts/nunito/800ExtraBold";
import { Pacifico_400Regular } from "@expo-google-fonts/pacifico/400Regular";

export const FUENTES = {
  Fraunces_800ExtraBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Pacifico_400Regular,
  Anton_400Regular,
  Archivo_500Medium,
  Archivo_700Bold,
};

export const fuente = {
  titulo: "Fraunces_800ExtraBold", // nombre del producto (Vitrina)
  texto: "Nunito_700Bold",
  textoFuerte: "Nunito_800ExtraBold",
  manuscrita: "Pacifico_400Regular", // Fiesta
  rotulo: "Anton_400Regular", // Etiqueta: letras gruesas y angostas
  etiqueta: "Archivo_500Medium",
  etiquetaFuerte: "Archivo_700Bold",
};
