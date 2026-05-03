"use server";

import { redirect } from "next/navigation";

import type { CreateRecipeState } from "@/app/create/state";
import { createRecipeInitialState } from "@/app/create/state";
import { createClient } from "@/lib/supabase/server";

function getStringValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function parseLines(value: string) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export async function createRecipeAction(
  _prevState: CreateRecipeState,
  formData: FormData,
): Promise<CreateRecipeState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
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
    return {
      ...createRecipeInitialState,
      error: "Title, category, and difficulty are required.",
    };
  }

  if (!Number.isInteger(cookingTime) || cookingTime <= 0) {
    return {
      ...createRecipeInitialState,
      error: "Cooking time must be a positive number in minutes.",
    };
  }

  if (ingredients.length === 0 || instructions.length === 0) {
    return {
      ...createRecipeInitialState,
      error: "Please add at least one ingredient and one instruction step.",
    };
  }

  const { error } = await supabase.from("recipes").insert({
    user_id: user.id,
    title,
    description: description || null,
    ingredients,
    instructions,
    cooking_time: cookingTime,
    difficulty,
    category,
  });

  if (error) {
    return { ...createRecipeInitialState, error: error.message };
  }

  redirect("/?created=1");
}
