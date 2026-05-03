import Link from "next/link";
import { redirect } from "next/navigation";

import { CreateRecipeForm } from "@/app/create/create-recipe-form";
import { createClient } from "@/lib/supabase/server";

export default async function CreatePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10">
      <div className="mb-6">
        <Link href="/" className="text-sm text-slate-600 hover:underline">
          Back to dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">Create recipe</h1>
        <p className="mt-1 text-sm text-slate-600">
          Add your recipe details and publish it for everyone.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <CreateRecipeForm />
      </section>
    </main>
  );
}
