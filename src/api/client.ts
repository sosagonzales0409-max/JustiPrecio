// La "ventanilla" (ROADMAP §7): lo único que las pantallas conocen para pedir
// o guardar datos. Hoy la atiende un adaptador en memoria; después, uno con
// SQLite (LocalApiAdapter) y en v2 uno por HTTP. Las pantallas no cambian.
import type {
  IngredientDetail,
  IngredientListItem,
  IngredientMatch,
  NewIngredient,
  SuggestedIngredient,
  UpdatePrice,
} from "@/contract/ingredients";
import type { PricingOptions, RecipePricing } from "@/contract/pricing";
import type {
  RecipeCostPreview,
  RecipeDraft,
  RecipeEditable,
  RecipeItem,
  RecipeListItem,
} from "@/contract/recipes";
import type { Settings } from "@/contract/settings";

export interface ApiClient {
  // Recetas
  listRecipes(): Promise<RecipeListItem[]>;
  saveRecipe(draft: RecipeDraft): Promise<{ id: string }>;
  getRecipe(id: string): Promise<RecipeEditable | null>;
  updateRecipe(id: string, draft: RecipeDraft): Promise<void>;
  // Costo en vivo de las líneas mientras se captura (sin guardar).
  previewRecipeCost(items: RecipeItem[]): Promise<RecipeCostPreview>;

  // Resultado (V5)
  getPricing(recetaId: string): Promise<RecipePricing | null>;
  previewPricing(recetaId: string, opciones: PricingOptions): Promise<RecipePricing | null>;
  saveSaleOptions(recetaId: string, opciones: PricingOptions): Promise<void>;

  // Ingredientes
  listIngredients(): Promise<IngredientListItem[]>;
  listSuggestedIngredients(): Promise<SuggestedIngredient[]>;
  findIngredientMatch(nombre: string): Promise<IngredientMatch>;
  saveIngredient(data: NewIngredient): Promise<IngredientListItem>;
  getIngredient(id: string): Promise<IngredientDetail | null>;
  // Recalcula todas las recetas que lo usan y las marca con "precio de insumo cambió".
  updateIngredientPrice(id: string, data: UpdatePrice): Promise<{ recetasAfectadas: number }>;
  // Falla si alguna receta lo usa.
  deleteIngredient(id: string): Promise<void>;

  // Ajustes
  getSettings(): Promise<Settings>;
  updateSettings(data: Settings): Promise<void>;
}
