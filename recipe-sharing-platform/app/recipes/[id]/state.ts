export interface RecipeActionState {
  error: string | null;
  success: string | null;
}

export const recipeActionInitialState: RecipeActionState = {
  error: null,
  success: null,
};
