export interface CreateRecipeState {
  error: string | null;
  success: string | null;
}

export const createRecipeInitialState: CreateRecipeState = {
  error: null,
  success: null,
};
