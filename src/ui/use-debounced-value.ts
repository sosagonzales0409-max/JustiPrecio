import { useEffect, useState } from "react";

// Devuelve `value` solo cuando lleva `delay` ms sin cambiar. Sirve para no
// pedir datos con cada tecla: al escribir "250" se pide una vez, no tres.
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer); // si cambia antes, se cancela y empieza de nuevo
  }, [value, delay]);

  return debounced;
}
