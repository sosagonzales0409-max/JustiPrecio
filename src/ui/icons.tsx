// Íconos de la app (lucide-react-native).
// Cada ícono trae color y tamaño por defecto; se pueden sobrescribir con props.
// Catálogo completo: https://lucide.dev/icons
import {
  AlertTriangle,
  AtSign,
  BadgeDollarSign,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ImagePlus,
  Lock,
  MapPin,
  Phone,
  Plus,
  Search,
  Settings,
  Share2,
  ShoppingBasket,
  ShoppingCart,
  Trash2,
  X,
  type LucideIcon,
  type LucideProps,
} from "lucide-react-native";

import { colors, fontSize } from "./theme";

const STROKE = 2;

function makeIcon(Icon: LucideIcon, defaults: { color: string; size: number }) {
  function AppIcon(props: LucideProps) {
    return <Icon strokeWidth={STROKE} {...defaults} {...props} />;
  }
  AppIcon.displayName = Icon.displayName;
  return AppIcon;
}

export const IconBack = makeIcon(ChevronLeft, { color: colors.primary, size: fontSize.heading });
export const IconCheck = makeIcon(Check, { color: colors.white, size: fontSize.label });
export const IconChevron = makeIcon(ChevronRight, { color: colors.textMuted, size: fontSize.itemTitle });
export const IconSettings = makeIcon(Settings, { color: colors.textPrimary, size: fontSize.label });
export const IconCart = makeIcon(ShoppingCart, { color: colors.textPrimary, size: fontSize.label });
export const IconPrices = makeIcon(BadgeDollarSign, { color: colors.textPrimary, size: fontSize.label });
export const IconClose = makeIcon(X, { color: colors.textSecondary, size: fontSize.itemTitle });
export const IconSearch = makeIcon(Search, { color: colors.textPrimary, size: fontSize.label });
export const IconPlus = makeIcon(Plus, { color: colors.textPrimary, size: fontSize.label });
export const IconTrash = makeIcon(Trash2, { color: colors.danger, size: fontSize.label });
export const IconWarning = makeIcon(AlertTriangle, { color: colors.warning, size: fontSize.body });
export const IconAddPhoto = makeIcon(ImagePlus, { color: colors.primary, size: fontSize.heading });
export const IconShare = makeIcon(Share2, { color: colors.white, size: fontSize.label });
// Función de Pro sin suscripción (marca pequeña junto al botón).
export const IconLock = makeIcon(Lock, { color: colors.white, size: 10 });
// Datos del negocio en la ficha de Compartir (cada plantilla pasa su color).
export const IconPhone = makeIcon(Phone, { color: colors.primary, size: fontSize.caption });
export const IconAt = makeIcon(AtSign, { color: colors.primary, size: fontSize.caption });
export const IconPlace = makeIcon(MapPin, { color: colors.primary, size: fontSize.caption });
export const IconClock = makeIcon(Clock, { color: colors.primary, size: fontSize.caption });
export const IconRecipes = makeIcon(BookOpen, { color: colors.textPrimary, size: fontSize.heading });
export const IconIngredients = makeIcon(ShoppingBasket, { color: colors.textPrimary, size: fontSize.heading });
