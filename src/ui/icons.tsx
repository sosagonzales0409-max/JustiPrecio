// Íconos de la app (lucide-react-native).
// Cada ícono trae color y tamaño por defecto; se pueden sobrescribir con props.
// Catálogo completo: https://lucide.dev/icons
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Settings,
  ShoppingBasket,
  Trash2,
  type LucideIcon,
  type LucideProps,
} from 'lucide-react-native';

import { colors, fontSize } from './theme';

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
export const IconSearch = makeIcon(Search, { color: colors.textPrimary, size: fontSize.label });
export const IconPlus = makeIcon(Plus, { color: colors.textPrimary, size: fontSize.label });
export const IconTrash = makeIcon(Trash2, { color: colors.danger, size: fontSize.label });
export const IconWarning = makeIcon(AlertTriangle, { color: colors.warning, size: fontSize.body });
export const IconRecipes = makeIcon(BookOpen, { color: colors.textPrimary, size: fontSize.heading });
export const IconIngredients = makeIcon(ShoppingBasket, { color: colors.textPrimary, size: fontSize.heading });
