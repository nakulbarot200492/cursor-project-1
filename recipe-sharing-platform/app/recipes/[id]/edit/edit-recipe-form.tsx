"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { updateRecipeAction } from "@/app/recipes/[id]/actions";
import { recipeActionInitialState, type RecipeActionState } from "@/app/recipes/[id]/state";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-md bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "Saving..." : "Save changes"}
    </button>
  );
}

export function EditRecipeForm({
  recipe,
}: {
  recipe: {
    id: string;
    title: string;
    description: string | null;
    ingredients: string[];
    instructions: string[];
    cooking_time: number;
    difficulty: string;
    category: string;
  };
}) {
  const updateWithId = updateRecipeAction.bind(null, recipe.id);
  const [state, formAction] = useActionState<RecipeActionState, FormData>(
    updateWithId,
    recipeActionInitialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="title" className="text-sm font-medium text-slate-700">
          Title
        </label>
        <input
          id="title"
          name="title"
          defaultValue={recipe.title}
          required
          maxLength={120}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none ring-slate-200 focus:ring-2"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="description" className="text-sm font-medium text-slate-700">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          defaultValue={recipe.description || ""}
          rows={3}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none ring-slate-200 focus:ring-2"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="ingredients" className="text-sm font-medium text-slate-700">
          Ingredients (one per line)
        </label>
        <textarea
          id="ingredients"
          name="ingredients"
          defaultValue={recipe.ingredients.join("\n")}
          required
          rows={5}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none ring-slate-200 focus:ring-2"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="instructions" className="text-sm font-medium text-slate-700">
          Instructions (one step per line)
        </label>
        <textarea
          id="instructions"
          name="instructions"
          defaultValue={recipe.instructions.join("\n")}
          required
          rows={5}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none ring-slate-200 focus:ring-2"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="cookingTime" className="text-sm font-medium text-slate-700">
            Cooking time (min)
          </label>
          <input
            id="cookingTime"
            name="cookingTime"
            type="number"
            defaultValue={recipe.cooking_time}
            min={1}
            required
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none ring-slate-200 focus:ring-2"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="difficulty" className="text-sm font-medium text-slate-700">
            Difficulty
          </label>
          <select
            id="difficulty"
            name="difficulty"
            defaultValue={recipe.difficulty}
            required
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none ring-slate-200 focus:ring-2"
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="category" className="text-sm font-medium text-slate-700">
            Category
          </label>
          <input
            id="category"
            name="category"
            defaultValue={recipe.category}
            required
            maxLength={40}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none ring-slate-200 focus:ring-2"
          />
        </div>
      </div>

      {state.error ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}

      <SubmitButton />
    </form>
  );
}
