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

export const colors = {
  primary: '#0088ff',
  success: '#2E9E5B',
  danger: '#D9534F',
  warning: '#FC9E3A',
  warningBackground: '#FFF8ED', // fondo de tarjetas de aviso
  background: '#F5F5F5',
  card: '#FFFFFF',
  border: '#EEEEEE',
  chipInactive: '#E5E5E5',
  tabActive: '#CDFEF9',
  statusBar: 'green',
  textPrimary: '#1A1A1A',
  textSecondary: '#7A7C80',
  textMuted: '#999999',
  white: '#FFFFFF',
  overlay: 'rgba(0, 0, 0, 0.5)',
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

// Botón de ícono del encabezado (ajustes, buscar…): área de toque y tamaño del ícono.
export const headerIcon = {
  touch: 44,
  size: 28,
};

// Barra de pestañas (sin contar el espacio de la barra de navegación del sistema).
export const tabBar = {
  height: 70,
  iconSize: 30,
};
