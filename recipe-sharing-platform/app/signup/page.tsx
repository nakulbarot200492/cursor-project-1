import Link from "next/link";
import { redirect } from "next/navigation";

import { SignupForm } from "@/app/signup/signup-form";
import { createClient } from "@/lib/supabase/server";

export default async function SignupPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md items-center px-4 py-12">
      <section className="w-full rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <Link href="/" className="text-sm text-slate-600 hover:underline">
            Back to home
          </Link>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">Create account</h1>
          <p className="mt-1 text-sm text-slate-600">
            Join RecipeShare and start posting your recipes.
          </p>
        </div>
        <SignupForm />
      </section>
    </main>
  );
}
