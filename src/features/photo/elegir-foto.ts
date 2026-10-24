import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { Alert } from "react-native";

import type { NewImage } from "@/contract/share";

export type OrigenFoto = "camara" | "galeria";

interface Formato {
  aspecto: [number, number]; // recorte
  maxLado: number; // lado más largo guardado, en píxeles
}

// Foto del producto: nítida en WhatsApp y ligera en el respaldo.
export const FORMATO_PRODUCTO: Formato = { aspecto: [4, 3], maxLado: 1024 };
// Logo: cuadrado y chico, se muestra en un círculo.
export const FORMATO_LOGO: Formato = { aspecto: [1, 1], maxLado: 512 };

const CALIDAD_JPEG = 0.7;

// Pregunta de dónde sacar la imagen. null = canceló.
export const preguntarOrigen = (titulo: string) =>
  new Promise<OrigenFoto | null>((resolve) => {
    Alert.alert(
      titulo,
      undefined,
      [
        { text: "Cancelar", style: "cancel", onPress: () => resolve(null) },
        { text: "Galería", onPress: () => resolve("galeria") },
        { text: "Tomar foto", onPress: () => resolve("camara") },
      ],
      { cancelable: true, onDismiss: () => resolve(null) },
    );
  });

// Abre la cámara o el selector de fotos del sistema (este no pide permiso de
// galería) y devuelve la foto reducida en base64. null = canceló.
export async function elegirFoto(origen: OrigenFoto, formato: Formato): Promise<NewImage | null> {
  const opciones: ImagePicker.ImagePickerOptions = {
    mediaTypes: "images",
    allowsEditing: true,
    aspect: formato.aspecto,
    quality: 1,
  };
  let resultado: ImagePicker.ImagePickerResult;
  if (origen === "camara") {
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) throw new Error("Sin permiso para usar la cámara");
    resultado = await ImagePicker.launchCameraAsync(opciones);
  } else {
    resultado = await ImagePicker.launchImageLibraryAsync(opciones);
  }
  if (resultado.canceled) return null;

  const { uri, width, height } = resultado.assets[0];
  const contexto = ImageManipulator.manipulate(uri);
  // Solo se achica; una foto chica se queda igual.
  if (Math.max(width, height) > formato.maxLado) {
    contexto.resize(width >= height ? { width: formato.maxLado } : { height: formato.maxLado });
  }
  const imagen = await contexto.renderAsync();
  const guardada = await imagen.saveAsync({ format: SaveFormat.JPEG, compress: CALIDAD_JPEG, base64: true });
  if (!guardada.base64) throw new Error("No se pudo leer la foto");
  return { base64: guardada.base64, ancho: guardada.width, alto: guardada.height };
}
