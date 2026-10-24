// Recordatorio de respaldo (D56) — api.getBackupStatus(). El archivo de
// respaldo en sí no pasa por la API (src/db/respaldo.ts); aquí solo las fechas.

export interface BackupStatus {
  ultimoRespaldo: string; // "Último respaldo: hace 40 días" · "Aún no haces un respaldo"
  recordar: boolean; // mostrar el aviso en Recetas
}
