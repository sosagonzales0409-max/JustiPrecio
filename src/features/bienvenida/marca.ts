import Storage from "expo-sqlite/kv-store";

// Marca de "ya vio la bienvenida". Va en el almacén clave-valor de expo-sqlite,
// que es otro archivo: es un dato del teléfono, no viaja en los respaldos.
const CLAVE = "bienvenida_vista";

export const bienvenidaVista = () => Storage.getItemSync(CLAVE) === "1";

export const marcarBienvenidaVista = () => Storage.setItemSync(CLAVE, "1");
