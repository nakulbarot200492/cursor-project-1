import Link from "next/link";
import { redirect } from "next/navigation";

import { signOutAction } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/server";

export default async function SavedRecipesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // 1. Fetch the IDs of all recipes the user has liked
  const { data: likes } = await supabase
    .from("likes")
    .select("recipe_id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const likedRecipeIds = (likes ?? []).map((like) => like.recipe_id);

  // 2. Fetch the actual recipe details
  const { data: recipes } = likedRecipeIds.length > 0
    ? await supabase
        .from("recipes")
        .select("id,title,category,difficulty,cooking_time,user_id")
        .in("id", likedRecipeIds)
    : { data: [] };

  // 3. Fetch profiles for the recipe creators so we can show "By [Name]"
  const profileIds = Array.from(new Set((recipes ?? []).map((r) => r.user_id)));
  const { data: profiles } = profileIds.length > 0
    ? await supabase
        .from("profiles")
        .select("id,username,full_name")
        .in("id", profileIds)
    : { data: [] };

  // Helper to format names nicely
  function displayName(p: { username: string | null; full_name: string | null } | null): string {
    if (!p) return "Member";
    if (p.full_name?.trim()) return p.full_name.trim();
    const u = p.username?.trim() ?? "";
    if (u && !/^user_[a-f0-9]{8}$/i.test(u)) return u;
    return "Member";
  }

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, displayName(p)]));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link href="/" className="text-lg font-semibold hover:text-slate-600 transition-colors">
              RecipeShare
            </Link>
            <Link href="/saved" className="text-sm font-medium text-slate-900 border-b-2 border-slate-900 py-5">
              Saved Recipes
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <form action={signOutAction}>
              <button
                type="submit"
                className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Log out
              </button>
            </form>
          </div>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Saved Recipes</h1>
          <p className="mt-2 text-slate-600">All the recipes you have liked and saved for later.</p>
        </div>

        {likedRecipeIds.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <p className="text-slate-600">You haven't saved any recipes yet.</p>
            <Link 
              href="/"
              className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
            >
              Explore Recipes
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(recipes ?? []).map((recipe) => (
              <Link key={recipe.id} href={`/recipes/${recipe.id}`} className="block group">
                <article className="rounded-xl border border-slate-200 bg-white p-4 transition-all group-hover:shadow-md group-hover:border-slate-300 relative">
                  <h3 className="font-semibold text-slate-900 group-hover:text-slate-600">{recipe.title}</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    By <span className="font-medium text-slate-700">{profileMap.get(recipe.user_id) ?? "Member"}</span>
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {recipe.category}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 capitalize">
                      {recipe.difficulty}
                    </span>
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-600">
                      {recipe.cooking_time}m
                    </span>
                    <div className="ml-auto text-red-500">
                      {/* Heart Icon to indicate it's liked */}
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                        <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
                      </svg>
                    </div>
                  </div>
                </article>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
