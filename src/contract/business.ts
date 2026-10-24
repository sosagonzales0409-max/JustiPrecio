// Mi negocio — api.getBusiness() / api.updateBusiness(). Todo es opcional y
// sale en la ficha de Compartir.
import { z } from "zod";

const texto = z.string().trim().max(60, "Máximo 60 caracteres");

export const businessSchema = z.object({
  nombreNegocio: texto,
  contacto: texto, // WhatsApp o teléfono
  redesSociales: texto, // ej. "@pasteleria.luna"
  zonaEntrega: texto,
  horario: texto, // días y horario
});

export type Business = z.infer<typeof businessSchema>;
