// Design tokens compartidos por toda la app: el mismo TIPO de elemento
// se ve igual en cualquier pantalla o modal.
//
// Jerarquía tipográfica (de mayor a menor):
//   heading (20)   -> título de pantalla / título de modal
//   itemTitle (18) -> nombre de receta o ingrediente, totales
//   label (16)     -> labels de formulario, texto de botones
//   body (15)      -> texto normal, precios
//   caption (13)   -> subtítulos secundarios, ayudas
//   small (12)     -> badges chicos, texto de íconos inline
//
// Paleta (ajuste dic 2026, el mismo de LudyShop): la familia de colores de
// siempre, afinada para leerse con sol (contraste AA sobre blanco):
//   - primary más profundo: el texto blanco encima pasa de 3.5:1 a 4.7:1.
//     También es el color del encabezado (antes blanco con franja verde).
//   - grises con un toque azul para que combinen con el primario.
//   - success/danger más oscuros para usarse también como texto.
//   - warning es solo RELLENO (2:1 como texto); para texto usar warningDark.
//   - *Soft: fondos claros de avisos, pestaña activa y estados.

export const colors = {
  primary: "#0A72E0",
  primaryDark: "#0A5FBF", // texto azul pequeño sobre blanco o primarySoft
  primarySoft: "#E6F0FC", // pestaña activa, fondos tonales
  success: "#1E8449",
  successSoft: "#E3F3E9",
  danger: "#C9372C",
  dangerSoft: "#FBE7E5",
  warning: "#F29A2E", // solo relleno (puntos, bordes, íconos); nunca texto
  warningDark: "#9A560B", // texto de aviso ("Sin precio") y botón del aviso
  warningSoft: "#FDF0DE", // fondo de tarjetas de aviso
  background: "#F2F5F9",
  card: "#FFFFFF",
  border: "#ECF0F4", // divisores dentro de tarjetas
  cardBorder: "#DFE5EC", // borde de tarjetas y barras
  inputBorder: "#D3D9E1", // borde de campos de texto
  chipInactive: "#E4E9F0",
  textPrimary: "#16202B",
  textSecondary: "#5C6773",
  textMuted: "#6B7480", // antes #999 (2.8:1); ahora cumple AA
  label: "#3A4552", // etiquetas de campo
  placeholder: "#6B7480", // placeholders y el "$" de los montos
  white: "#FFFFFF",
  overlay: "rgba(0, 0, 0, 0.5)",
  fondoCompartir: "#E3F1FF", // arriba del degradado de la pantalla Compartir
  // Ficha "Vitrina": azul noche con el precio en azul de la app.
  vitrinaFondo: "#14223A",
  vitrinaSombra: "#0A1220", // oscurece la foto para leer el texto encima
  vitrinaPrecio: "#0B6FD0",
  vitrinaDetalle: "#44516A",
  vitrinaTexto: "#DCE6F5",
  vitrinaIcono: "#7FC0FF",
  vitrinaIconoFondo: "rgba(255, 255, 255, 0.1)",
  // Ficha "Fiesta": rosa mexicano con papel picado amarillo.
  fiestaFondo: "#E4007C",
  fiestaPicado: "#FFD23F",
  fiestaTinta: "#3A1030",
  fiestaChip: "rgba(255, 255, 255, 0.18)",
  // Ficha "Etiqueta de panadería": papel kraft, tinta café y sello rojo.
  etiquetaKraft: "#C99A62",
  etiquetaTinta: "#2B1A0E",
  etiquetaPapel: "#F3E3C7",
  etiquetaSello: "#9E2B25",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
};

export const radius = {
  sm: 8, // botones de ícono pequeños
  md: 12, // tarjetas
  lg: 14, // botones y chips
  xl: 20, // modales / bottom sheets
};

export const fontSize = {
  small: 12,
  caption: 13,
  body: 15,
  label: 16,
  itemTitle: 18,
  heading: 20,
  splash: 24,
};

export const buttonHeight = {
  chip: 44, // chips de ganancia, selector Entero / Por piezas
  action: 48, // botones principales (CTA) y los que los acompañan
};

// Botones de ícono chicos e inline — mismo tamaño de toque en toda la app.
export const iconButton = {
  size: 32,
  radius: radius.sm,
};

// Botón de ícono del encabezado (ajustes, buscar…): área de toque, tamaño y
// color del ícono (blanco sobre el encabezado azul).
export const headerIcon = {
  touch: 44,
  size: 26,
  color: colors.white,
};

// Campos de texto: mismo alto que los botones principales (toque de 48).
export const inputHeight = 48;

// Tarjeta estándar: borde fino en vez de sombra (una sola forma de elevar).
export const card = {
  backgroundColor: colors.card,
  borderWidth: 1,
  borderColor: colors.cardBorder,
  borderRadius: radius.md,
};

// Barra de pestañas (sin contar el espacio de la barra de navegación del
// sistema). La pestaña activa solo cambia el color del ícono y el texto.
export const tabBar = {
  height: 64,
  iconSize: 24,
  labelSize: 12,
};
