import { StyleSheet } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

export interface Parada {
  en: number; // 0 = arriba, 1 = abajo
  color: string;
  opacidad?: number;
}

interface Props {
  id: string; // único en la pantalla: el degradado se nombra con él
  paradas: Parada[];
}

// Degradado vertical que llena a su padre (el padre necesita overflow "hidden"
// si tiene esquinas redondeadas).
export function Degradado({ id, paradas }: Props) {
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {paradas.map((p) => (
            <Stop key={p.en} offset={p.en} stopColor={p.color} stopOpacity={p.opacidad ?? 1} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
