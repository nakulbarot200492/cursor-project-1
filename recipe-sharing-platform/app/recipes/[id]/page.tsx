import Link from "next/link";
import { notFound } from "next/navigation";

import { signOutAction } from "@/app/auth/actions";
import { deleteRecipeAction } from "@/app/recipes/[id]/actions";
import { createClient } from "@/lib/supabase/server";
import { LikeButton } from "@/components/ui/like-button";
import { CommentForm, DeleteCommentButton } from "@/components/ui/comment-components";

interface RecipePageProps {
  params: Promise<{ id: string }>;
}

export default async function RecipePage({ params }: RecipePageProps) {
  const { id } = await params;
  const supabase = await createClient();

  // Get current user (may be null for guests)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Fetch recipe — public policy allows everyone to read
  const { data: recipe, error } = await supabase
    .from("recipes")
    .select("id,title,description,ingredients,instructions,cooking_time,difficulty,category,user_id,created_at")
    .eq("id", id)
    .single();

  if (error || !recipe) {
    notFound();
  }

  // Fetch creator profile separately
  const { data: profile } = await supabase
    .from("profiles")
    .select("id,username,full_name")
    .eq("id", recipe.user_id)
    .single();

  // Prefer full_name, then real username, hide auto-generated user_XXXXXXXX
  function getDisplayName(p: { username: string | null; full_name: string | null } | null): string {
    if (!p) return "Member";
    if (p.full_name?.trim()) return p.full_name.trim();
    const u = p.username?.trim() ?? "";
    if (u && !/^user_[a-f0-9]{8}$/i.test(u)) return u;
    return "Member";
  }
  const creatorName = getDisplayName(profile ?? null);
  const isOwner = user?.id === recipe.user_id;

  // Parse ingredients — stored as JSON array
  const ingredients: string[] = Array.isArray(recipe.ingredients)
    ? recipe.ingredients
    : [];

  // Parse instructions — stored as text (newline-separated) or JSON array
  let instructions: string[] = [];
  if (Array.isArray(recipe.instructions)) {
    instructions = recipe.instructions;
  } else if (typeof recipe.instructions === "string") {
    instructions = recipe.instructions
      .split("\n")
      .map((s: string) => s.trim())
      .filter(Boolean);
  }

  const difficultyColors: Record<string, string> = {
    easy: "bg-emerald-100 text-emerald-700",
    medium: "bg-amber-100 text-amber-700",
    hard: "bg-red-100 text-red-700",
  };

  // Fetch likes count and user's like status
  const { count: likesCount } = await supabase
    .from("likes")
    .select("*", { count: "exact", head: true })
    .eq("recipe_id", id);
    
  let isLiked = false;
  if (user) {
    const { data: likeData } = await supabase
      .from("likes")
      .select("id")
      .match({ user_id: user.id, recipe_id: id })
      .single();
    isLiked = !!likeData;
  }

  // Fetch comments
  const { data: comments } = await supabase
    .from("comments")
    .select("id, content, created_at, user_id")
    .eq("recipe_id", id)
    .order("created_at", { ascending: true });

  // Fetch profiles for comment authors
  const commentUserIds = Array.from(new Set((comments ?? []).map((c) => c.user_id)));
  const { data: commentProfiles } = commentUserIds.length > 0
    ? await supabase.from("profiles").select("id,username,full_name").in("id", commentUserIds)
    : { data: [] };

  const commentProfileMap = new Map(
    (commentProfiles ?? []).map((p) => [p.id, getDisplayName(p)])
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link href="/" className="text-lg font-semibold hover:text-slate-600 transition-colors">
              RecipeShare
            </Link>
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

      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Back link */}
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 transition-colors mb-6"
        >
          ← Back to recipes
        </Link>

        {/* Recipe header */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm mb-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {recipe.title}
              </h1>

              {/* Creator name — visible to ALL users */}
              <p className="mt-2 text-sm text-slate-500">
                By{" "}
                <span className="font-medium text-slate-700">{creatorName}</span>
              </p>

              {recipe.description && (
                <p className="mt-3 text-slate-600 leading-relaxed">
                  {recipe.description}
                </p>
              )}
            </div>

            {isOwner && (
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  href={`/recipes/${id}/edit`}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Edit
                </Link>
                <form action={deleteRecipeAction.bind(null, id)}>
                  <button
                    type="submit"
                    className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100 transition-colors"
                  >
                    Delete
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Meta badges & Like button */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              {recipe.category}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                difficultyColors[recipe.difficulty] ?? "bg-slate-100 text-slate-600"
              }`}
            >
              {recipe.difficulty}
            </span>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-600">
              ⏱ {recipe.cooking_time} min
            </span>
            
            <div className="ml-auto">
              <LikeButton 
                recipeId={recipe.id} 
                initialLiked={isLiked} 
                initialCount={likesCount ?? 0} 
              />
            </div>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {/* Ingredients */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-slate-800">
              Ingredients
            </h2>
            {ingredients.length === 0 ? (
              <p className="text-sm text-slate-500">No ingredients listed.</p>
            ) : (
              <ul className="space-y-2">
                {ingredients.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-500">
                      {idx + 1}
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Instructions */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-slate-800">
              Instructions
            </h2>
            {instructions.length === 0 ? (
              <p className="text-sm text-slate-500">No instructions listed.</p>
            ) : (
              <ol className="space-y-3">
                {instructions.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-slate-700">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        {/* Comments Section */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800">
            Comments ({(comments ?? []).length})
          </h2>
          
          <div className="mt-6 space-y-5">
            {(comments ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">No comments yet. Be the first to share your thoughts!</p>
            ) : (
              (comments ?? []).map((comment) => (
                <div key={comment.id} className="flex gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600 uppercase">
                    {(commentProfileMap.get(comment.user_id) ?? "A")[0]}
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-slate-900">
                        {commentProfileMap.get(comment.user_id) ?? "Member"}
                      </p>
                      <time className="text-xs text-slate-500">
                        {new Date(comment.created_at).toLocaleDateString()}
                      </time>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {comment.content}
                    </p>
                    {user?.id === comment.user_id && (
                      <DeleteCommentButton commentId={comment.id} />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {user ? (
            <CommentForm recipeId={recipe.id} />
          ) : (
            <div className="mt-6 rounded-lg bg-slate-50 p-4 text-center">
              <p className="text-sm text-slate-600">
                Please <Link href="/login" className="font-medium text-slate-900 hover:underline">log in</Link> to join the discussion.
              </p>
            </div>
          )}
        </div>

        {/* CTA for guests */}
        {!user && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <p className="text-slate-600 text-sm">
              Want to share your own recipes?
            </p>
            <div className="mt-3 flex justify-center gap-3">
              <Link
                href="/signup"
                className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
              >
                Sign up free
              </Link>
              <Link
                href="/login"
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Log in
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
