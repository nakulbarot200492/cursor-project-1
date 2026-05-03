import Link from "next/link";

import { signOutAction } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/server";

export default async function Home({ searchParams }: { searchParams?: Promise<{ query?: string }> }) {
  const { query } = (await searchParams) || {};
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let queryBuilder = supabase
    .from("recipes")
    .select("id,title,category,difficulty,cooking_time,user_id,created_at")
    .order("created_at", { ascending: false })
    .limit(24);

  if (query) {
    queryBuilder = queryBuilder.ilike("title", `%${query}%`);
  }

  const { data: recipes, error: recipeError } = await queryBuilder;

  // Fetch profiles for all recipe creators in one query
  const profileIds = Array.from(new Set((recipes ?? []).map((r) => r.user_id)));
  const { data: profiles } =
    profileIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id,username,full_name")
          .in("id", profileIds)
      : { data: [] as { id: string; username: string | null; full_name: string | null }[] };

  // Helper: prefer full_name, then username (skip auto-generated user_XXXXXXXX), then "Member"
  function displayName(p: { username: string | null; full_name: string | null } | null): string {
    if (!p) return "Member";
    if (p.full_name?.trim()) return p.full_name.trim();
    const u = p.username?.trim() ?? "";
    // Hide auto-generated IDs that look like user_a1b2c3d4
    if (u && !/^user_[a-f0-9]{8}$/i.test(u)) return u;
    return "Member";
  }

  const profileMap = new Map(
    (profiles ?? []).map((p) => [p.id, displayName(p)]),
  );

  const myRecipes = (recipes ?? []).filter((r) => r.user_id === user?.id);
  const otherRecipes = (recipes ?? []).filter((r) => r.user_id !== user?.id);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <p className="text-lg font-semibold text-slate-900">RecipeShare</p>
            {user && (
              <Link href="/saved" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">
                Saved Recipes
              </Link>
            )}
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <form action={signOutAction}>
                <button
                  type="submit"
                  className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Log out
                </button>
              </form>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      <main>
        <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                {user ? "Your recipe dashboard" : "Recipe dashboard"}
              </h1>
              <p className="mt-2 text-slate-600">
                {user
                  ? "Create recipes and explore what the community is cooking."
                  : "Log in to create recipes. You can browse community recipes below."}
              </p>
            </div>
            <div className="flex gap-2">
              {user ? (
                <Link
                  href="/create"
                  className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
                >
                  Create recipe
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
                >
                  Log in to create
                </Link>
              )}
            </div>
          </div>
          <div className="mt-6 flex max-w-md items-center">
            <form action="/" className="flex w-full items-center gap-2">
              <input
                type="search"
                name="query"
                defaultValue={query}
                placeholder="Search recipes by title..."
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none ring-slate-200 focus:ring-2"
              />
              <button
                type="submit"
                className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 transition-colors"
              >
                Search
              </button>
            </form>
          </div>
        </section>

        {recipeError ? (
          <section className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6 lg:px-8">
            <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              Could not load recipes: {recipeError.message}
            </p>
          </section>
        ) : null}

        {user ? (
          <section className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
            <h2 className="mb-4 text-xl font-semibold">My recipes</h2>
            {myRecipes.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
                You have not created any recipe yet. Click Create recipe to add one.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {myRecipes.map((recipe) => (
                  <Link key={recipe.id} href={`/recipes/${recipe.id}`} className="block group">
                    <article className="rounded-xl border border-slate-200 bg-white p-4 transition-shadow group-hover:shadow-md group-hover:border-slate-300">
                      <h3 className="font-semibold group-hover:text-slate-600">{recipe.title}</h3>
                      <p className="mt-1 text-sm text-slate-500">
                        By <span className="font-medium text-slate-700">{profileMap.get(recipe.user_id) ?? "Anonymous"}</span>
                      </p>
                      <p className="mt-2 text-sm text-slate-600">
                        {recipe.category} · {recipe.difficulty} · {recipe.cooking_time} min
                      </p>
                    </article>
                  </Link>
                ))}
              </div>
            )}
          </section>
        ) : null}

        <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
          <h2 className="mb-4 text-xl font-semibold">Community recipes</h2>
          {otherRecipes.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
              No recipes available yet.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {otherRecipes.map((recipe) => (
                <Link key={recipe.id} href={`/recipes/${recipe.id}`} className="block group">
                  <article className="rounded-xl border border-slate-200 bg-white p-4 transition-shadow group-hover:shadow-md group-hover:border-slate-300">
                    <h3 className="font-semibold group-hover:text-slate-600">{recipe.title}</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      By <span className="font-medium text-slate-700">{profileMap.get(recipe.user_id) ?? "Anonymous"}</span>
                    </p>
                    <p className="mt-2 text-sm text-slate-600">
                      {recipe.category} · {recipe.difficulty} · {recipe.cooking_time} min
                    </p>
                  </article>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
