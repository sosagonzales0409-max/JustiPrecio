// Único punto de entrada a la librería decimal: todo `core` importa `Big` desde
// aquí, así que cambiar de librería solo toca este archivo.
// Los tipos de big.js usan `export =`, y la regla import/no-named-as-default
// lo marca por error aunque la librería sí exporta `default`.
// eslint-disable-next-line import/no-named-as-default
import Big from "big.js";

export { Big };
