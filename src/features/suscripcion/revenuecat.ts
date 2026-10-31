// Suscripción Pro con RevenueCat (D58). Sin cuenta: RevenueCat le da un ID
// anónimo a cada teléfono. El estado Pro NO va en SQLite (viaja en el
// respaldo); lo da RevenueCat.
//
// USO: llamar configureRevenueCat() una sola vez en el _layout raíz y leer el
// estado con usePro() (use-pro.ts).
import Purchases, { LOG_LEVEL, type CustomerInfo } from "react-native-purchases";

// Keys públicas de RevenueCat (van dentro de la app; las secretas empiezan con sk_).
// En desarrollo, la Test Store (compras simuladas); en la app publicada, Google Play.
// Con la de prueba en producción el SDK se cierra y Google rechaza la app.
const REVENUECAT_API_KEY = __DEV__ ? "test_HVtWThyXvLdFpcFwKSGRHollTnf" : "goog_gvIPUnYTyvlgifGFUszwLNTIcVb";

// Identificador del entitlement en el panel de RevenueCat.
export const PRO_ENTITLEMENT_ID = "justiprecio_pro";

export type ProStatus = {
  isPro: boolean;
  isLoading: boolean; // aún no llega la primera respuesta de RevenueCat
  expirationDate: string | null; // fecha ISO en que vence o se cobra de nuevo
  willRenew: boolean; // false si ya la canceló (sigue Pro hasta expirationDate)
};

const FREE_STATUS: ProStatus = { isPro: false, isLoading: false, expirationDate: null, willRenew: false };

// Lo que dice RevenueCat.
let customerStatus: ProStatus = { ...FREE_STATUS, isLoading: true };
// Solo desarrollo: forzar Pro (true) o gratis (false); null = usar RevenueCat.
let devOverride: boolean | null = null;
// Lo que ve la app: customerStatus, salvo que haya devOverride.
let currentStatus: ProStatus = customerStatus;
const listeners = new Set<() => void>();

function notifyListeners() {
  currentStatus = devOverride === null ? customerStatus : { ...FREE_STATUS, isPro: devOverride };
  listeners.forEach((listener) => listener());
}

export function handleCustomerInfo(customerInfo: CustomerInfo) {
  const entitlement = customerInfo.entitlements.active[PRO_ENTITLEMENT_ID];
  customerStatus = entitlement
    ? {
        isPro: true,
        isLoading: false,
        expirationDate: entitlement.expirationDate,
        willRenew: entitlement.willRenew,
      }
    : FREE_STATUS;
  notifyListeners();
}

let isConfigured = false;

export function configureRevenueCat() {
  if (isConfigured) return;
  isConfigured = true;
  if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.DEBUG);
  Purchases.configure({ apiKey: REVENUECAT_API_KEY });
  // Avisa cada vez que cambia: compra, restaura o vence.
  Purchases.addCustomerInfoUpdateListener(handleCustomerInfo);
  Purchases.getCustomerInfo()
    .then(handleCustomerInfo)
    .catch((error) => {
      // Sin internet y sin respuesta guardada: se trata como gratis.
      console.error("getCustomerInfo", error);
      customerStatus = FREE_STATUS;
      notifyListeners();
    });
}

// Para useSyncExternalStore (use-pro.ts).
export const proStatusStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot: () => currentStatus,
};

// Interruptor de Ajustes → Desarrollo.
export const devProOverride = {
  get: () => devOverride,
  set(value: boolean | null) {
    devOverride = value;
    notifyListeners();
  },
};
