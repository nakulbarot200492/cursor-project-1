"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { type RecipeActionState, recipeActionInitialState } from "./state";

function getStringValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function parseLines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

// ── DELETE ────────────────────────────────────────────────────────────────────
export async function deleteRecipeAction(recipeId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Verify ownership before deleting
  const { data: recipe } = await supabase
    .from("recipes")
    .select("user_id")
    .eq("id", recipeId)
    .single();

  if (!recipe || recipe.user_id !== user.id) {
    redirect("/");
  }

  await supabase.from("recipes").delete().eq("id", recipeId);
  redirect("/");
}

// ── UPDATE ────────────────────────────────────────────────────────────────────
export async function updateRecipeAction(
  recipeId: string,
  _prevState: RecipeActionState,
  formData: FormData,
): Promise<RecipeActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Verify ownership before updating
  const { data: existing } = await supabase
    .from("recipes")
    .select("user_id")
    .eq("id", recipeId)
    .single();

  if (!existing || existing.user_id !== user.id) {
    return { ...recipeActionInitialState, error: "Unauthorized." };
  }

  const title = getStringValue(formData, "title");
  const description = getStringValue(formData, "description");
  const ingredientsInput = getStringValue(formData, "ingredients");
  const instructionsInput = getStringValue(formData, "instructions");
  const cookingTimeInput = getStringValue(formData, "cookingTime");
  const difficulty = getStringValue(formData, "difficulty");
  const category = getStringValue(formData, "category");

  const ingredients = parseLines(ingredientsInput);
  const instructions = parseLines(instructionsInput);
  const cookingTime = Number(cookingTimeInput);

  if (!title || !category || !difficulty) {
    return { ...recipeActionInitialState, error: "Title, category, and difficulty are required." };
  }
  if (!Number.isInteger(cookingTime) || cookingTime <= 0) {
    return { ...recipeActionInitialState, error: "Cooking time must be a positive number in minutes." };
  }
  if (ingredients.length === 0 || instructions.length === 0) {
    return { ...recipeActionInitialState, error: "Please add at least one ingredient and one instruction step." };
  }

  const { error } = await supabase
    .from("recipes")
    .update({
      title,
      description: description || null,
      ingredients,
      instructions,
      cooking_time: cookingTime,
      difficulty,
      category,
    })
    .eq("id", recipeId);

  if (error) {
    return { ...recipeActionInitialState, error: error.message };
  }

  redirect(`/recipes/${recipeId}`);
}

// ── SOCIAL FEATURES ───────────────────────────────────────────────────────────
export async function toggleLikeAction(recipeId: string, currentlyLiked: boolean) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Must be logged in to like." };

  if (currentlyLiked) {
    const { error } = await supabase
      .from("likes")
      .delete()
      .match({ user_id: user.id, recipe_id: recipeId });
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase
      .from("likes")
      .insert({ user_id: user.id, recipe_id: recipeId });
    if (error) return { error: error.message };
  }
  revalidatePath(`/recipes/${recipeId}`);
  return { success: true };
}

export async function addCommentAction(recipeId: string, formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Must be logged in to comment." };

  const content = getStringValue(formData, "content");
  if (!content) return { error: "Comment cannot be empty." };

  const { error } = await supabase
    .from("comments")
    .insert({ user_id: user.id, recipe_id: recipeId, content });
  
  if (error) return { error: error.message };
  revalidatePath(`/recipes/${recipeId}`);
  return { success: true };
}

export async function deleteCommentAction(commentId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Must be logged in to delete comments." };

  const { error } = await supabase
    .from("comments")
    .delete()
    .match({ id: commentId, user_id: user.id });

  if (error) return { error: error.message };
  revalidatePath(`/recipes/[id]`, "page"); // using generic revalidate or just revalidatePath
  return { success: true };
}
