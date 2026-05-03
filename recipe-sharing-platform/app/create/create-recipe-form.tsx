"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { createRecipeAction } from "@/app/create/actions";
import {
  createRecipeInitialState,
  type CreateRecipeState,
} from "@/app/create/state";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-md bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "Creating recipe..." : "Create recipe"}
    </button>
  );
}

export function CreateRecipeForm() {
  const [state, formAction] = useActionState<CreateRecipeState, FormData>(
    createRecipeAction,
    createRecipeInitialState,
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
          required
          maxLength={120}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none ring-slate-200 focus:ring-2"
          placeholder="Creamy Mushroom Pasta"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="description" className="text-sm font-medium text-slate-700">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none ring-slate-200 focus:ring-2"
          placeholder="A quick and rich pasta recipe for weeknights."
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="ingredients" className="text-sm font-medium text-slate-700">
          Ingredients (one per line)
        </label>
        <textarea
          id="ingredients"
          name="ingredients"
          required
          rows={5}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none ring-slate-200 focus:ring-2"
          placeholder={"200g pasta\n1 cup cream\n2 garlic cloves"}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="instructions" className="text-sm font-medium text-slate-700">
          Instructions (one step per line)
        </label>
        <textarea
          id="instructions"
          name="instructions"
          required
          rows={5}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none ring-slate-200 focus:ring-2"
          placeholder={"Boil pasta.\nSaute garlic.\nAdd cream and combine."}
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
            required
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none ring-slate-200 focus:ring-2"
            defaultValue=""
          >
            <option value="" disabled>
              Select
            </option>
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
            required
            maxLength={40}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none ring-slate-200 focus:ring-2"
            placeholder="Dinner"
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
