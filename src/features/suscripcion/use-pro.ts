import { useSyncExternalStore } from "react";

import { proStatusStore, type ProStatus } from "./revenuecat";

// ¿El usuario tiene Pro? Se actualiza solo al comprar, restaurar o vencer.
export function usePro(): ProStatus {
  return useSyncExternalStore(proStatusStore.subscribe, proStatusStore.getSnapshot);
}
