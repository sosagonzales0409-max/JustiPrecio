// La "ventanilla" (DECISIONS §7): lo único que las pantallas conocen para pedir
// o guardar datos. En v1 la atiende el adaptador local (src/api/local/servicios.ts,
// sobre SQLite); en v2, uno por HTTP. Las pantallas no cambian.
import type { BackupStatus } from "@/contract/backup";
import type {
  IngredientDetail,
  IngredientListItem,
  IngredientMatch,
  NewIngredient,
  SuggestedIngredient,
  UpdateIngredient,
  UpdatePrices,
  UpdatePricesResult,
} from "@/contract/ingredients";
import type { PricingOptions, RecipePricing } from "@/contract/pricing";
import type { PurchasePlan, PurchasePlanRequest } from "@/contract/purchase";
import type { RecipeCostPreview, RecipeDraft, RecipeEditable, RecipeItem, RecipeListItem } from "@/contract/recipes";
import type { Business } from "@/contract/business";
import type { Settings } from "@/contract/settings";
import type { NewImage, PlantillaFicha, ShareCard, StoredImage } from "@/contract/share";

export interface ApiClient {
  // Recetas
  listRecipes(): Promise<RecipeListItem[]>;
  saveRecipe(draft: RecipeDraft): Promise<{ id: string }>;
  getRecipe(id: string): Promise<RecipeEditable | null>;
  updateRecipe(id: string, draft: RecipeDraft): Promise<void>;
  // Los ingredientes que usaba se quedan.
  deleteRecipe(id: string): Promise<void>;
  // Copia con nombre "(copia)", mismos datos y ganancia; sin la foto.
  duplicateRecipe(id: string): Promise<{ id: string }>;

  // Plan de compras (V12): qué comprar para hacer una o varias recetas.
  getPurchasePlan(entrada: PurchasePlanRequest): Promise<PurchasePlan>;

  // Recordatorio de respaldo (D56)
  getBackupStatus(): Promise<BackupStatus>;
  // Se llama al exportar o importar un respaldo.
  markBackupDone(): Promise<void>;
  // "Ahora no": esconde el aviso unos días.
  postponeBackupReminder(): Promise<void>;
  // Costo en vivo de las líneas mientras se captura (sin guardar).
  previewRecipeCost(items: RecipeItem[]): Promise<RecipeCostPreview>;

  // Resultado (V5)
  getPricing(recetaId: string): Promise<RecipePricing | null>;
  previewPricing(recetaId: string, opciones: PricingOptions): Promise<RecipePricing | null>;
  saveSaleOptions(recetaId: string, opciones: PricingOptions): Promise<void>;

  // Foto del producto y Compartir (V11)
  getRecipeImage(recetaId: string): Promise<StoredImage | null>;
  saveRecipeImage(recetaId: string, imagen: NewImage): Promise<void>;
  removeRecipeImage(recetaId: string): Promise<void>;
  // Falla si a la receta le falta algún precio: no se comparte un precio incompleto.
  getShareCard(recetaId: string): Promise<ShareCard>;
  // Recuerda el diseño elegido para las siguientes fichas.
  saveShareTemplate(plantilla: PlantillaFicha): Promise<void>;

  // Ingredientes
  listIngredients(): Promise<IngredientListItem[]>;
  listSuggestedIngredients(): Promise<SuggestedIngredient[]>;
  findIngredientMatch(nombre: string): Promise<IngredientMatch>;
  saveIngredient(data: NewIngredient): Promise<IngredientListItem>;
  getIngredient(id: string): Promise<IngredientDetail | null>;
  // Si cambian el precio o el paquete, marca las recetas que lo usan con
  // "precio de insumo cambió" y devuelve cuántas son.
  updateIngredient(id: string, data: UpdateIngredient): Promise<{ recetasAfectadas: number }>;
  // Actualizar precios rápido (D55): varios precios a la vez; solo guarda los que cambiaron.
  updateIngredientPrices(data: UpdatePrices): Promise<UpdatePricesResult>;
  // Falla si alguna receta lo usa.
  deleteIngredient(id: string): Promise<void>;

  // Ajustes
  getSettings(): Promise<Settings>;
  updateSettings(data: Settings): Promise<void>;

  // Mi negocio (sale en la ficha de Compartir)
  getBusiness(): Promise<Business>;
  updateBusiness(data: Business): Promise<void>;
  getLogo(): Promise<StoredImage | null>;
  saveLogo(imagen: NewImage): Promise<void>;
  removeLogo(): Promise<void>;
}
