// Recordatorio de respaldo (D56). Se avisa solo si hubo cambios después del
// último respaldo y ya pasaron 30 días (desde el respaldo, o desde el primer
// dato si nunca hubo uno). "Ahora no" lo esconde 7 días.

export const DIAS_PARA_RECORDAR = 30;
export const DIAS_POSPUESTO = 7;

const DIA_MS = 24 * 60 * 60 * 1000;

// Días completos entre dos fechas.
export const diasEntre = (desde: Date, hasta: Date) => Math.floor((hasta.getTime() - desde.getTime()) / DIA_MS);

export const posponerHasta = (ahora: Date) => new Date(ahora.getTime() + DIAS_POSPUESTO * DIA_MS);

export interface EstadoRespaldo {
  ahora: Date;
  ultimoRespaldo: Date | null;
  pospuestoHasta: Date | null;
  primerDato: Date | null; // null = no hay datos
  ultimoCambio: Date | null;
}

export function debeRecordar({ ahora, ultimoRespaldo, pospuestoHasta, primerDato, ultimoCambio }: EstadoRespaldo) {
  if (!primerDato || !ultimoCambio) return false;
  if (ultimoRespaldo && ultimoCambio <= ultimoRespaldo) return false; // nada nuevo que respaldar
  if (pospuestoHasta && ahora < pospuestoHasta) return false;
  return diasEntre(ultimoRespaldo ?? primerDato, ahora) >= DIAS_PARA_RECORDAR;
}

// "hoy" · "ayer" · "hace 40 días"
export const haceDias = (dias: number) => (dias <= 0 ? "hoy" : dias === 1 ? "ayer" : `hace ${dias} días`);
