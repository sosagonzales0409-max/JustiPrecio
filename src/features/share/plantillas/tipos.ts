import type { Ref } from "react";
import type { LayoutChangeEvent, View } from "react-native";

import type { ShareCard, StoredImage } from "@/contract/share";
import { IconAt, IconClock, IconPhone, IconPlace } from "@/ui/icons";

// Lo que recibe cualquier plantilla de ficha. Todas pintan los mismos datos;
// solo cambia el diseño.
export interface FichaProps {
  // Va en el View de afuera, con collapsable={false}: así captureRef lo
  // encuentra en Android (si no, lo "aplana" por no dibujar nada propio).
  ref?: Ref<View>;
  foto: StoredImage;
  logo: StoredImage | null;
  datos: ShareCard; // lo que no se quiera incluir llega en null
  mensaje: string;
  onLayout?: (e: LayoutChangeEvent) => void;
}

// Datos para pedir, en el orden en que se muestran (solo los que llegan).
export const datosDeContacto = (datos: ShareCard) =>
  (
    [
      { clave: "contacto", valor: datos.contacto },
      { clave: "redes", valor: datos.redesSociales },
      { clave: "zona", valor: datos.zonaEntrega },
      { clave: "horario", valor: datos.horario },
    ] as const
  ).filter((d): d is typeof d & { valor: string } => !!d.valor);

export type ClaveContacto = ReturnType<typeof datosDeContacto>[number]["clave"];

// Ícono de cada dato para pedir (cada plantilla le pone su color).
export const ICONOS_CONTACTO: Record<ClaveContacto, typeof IconPhone> = {
  contacto: IconPhone,
  redes: IconAt,
  zona: IconPlace,
  horario: IconClock,
};
