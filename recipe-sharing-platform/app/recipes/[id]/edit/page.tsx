import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { EditRecipeForm } from "@/app/recipes/[id]/edit/edit-recipe-form";
import { createClient } from "@/lib/supabase/server";

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: recipe, error } = await supabase
    .from("recipes")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !recipe) {
    notFound();
  }

  // Only the creator can edit
  if (recipe.user_id !== user.id) {
    redirect(`/recipes/${id}`);
  }

  // Parse arrays if they came back as JSON strings (safety check)
  const ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
  let instructions: string[] = [];
  if (Array.isArray(recipe.instructions)) {
    instructions = recipe.instructions;
  } else if (typeof recipe.instructions === "string") {
    instructions = recipe.instructions
      .split("\n")
      .map((s: string) => s.trim())
      .filter(Boolean);
  }

  const recipeData = {
    ...recipe,
    ingredients,
    instructions,
  };

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10">
      <div className="mb-6">
        <Link href={`/recipes/${id}`} className="text-sm text-slate-600 hover:underline">
          ← Back to recipe
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">Edit recipe</h1>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <EditRecipeForm recipe={recipeData} />
      </section>
    </main>
  );
}
