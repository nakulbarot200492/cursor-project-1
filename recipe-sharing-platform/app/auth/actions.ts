"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { authInitialState, type AuthActionState } from "@/app/auth/state";

function getStringValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isValidEmail(email: string) {
  return /\S+@\S+\.\S+/.test(email);
}

export async function signUpAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = getStringValue(formData, "email");
  const password = getStringValue(formData, "password");
  const username = getStringValue(formData, "username").toLowerCase();
  const fullName = getStringValue(formData, "fullName");

  if (!email || !password || !username) {
    return {
      ...authInitialState,
      error: "Email, username, and password are required.",
    };
  }

  if (!isValidEmail(email)) {
    return { ...authInitialState, error: "Please enter a valid email address." };
  }

  if (password.length < 6) {
    return { ...authInitialState, error: "Password must be at least 6 characters." };
  }

  if (username.length < 3 || username.length > 30) {
    return {
      ...authInitialState,
      error: "Username must be between 3 and 30 characters.",
    };
  }

  const supabase = await createClient();

  const { data: signUpData, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        username,
        full_name: fullName || null,
      },
    },
  });

  if (error) {
    return { ...authInitialState, error: error.message };
  }

  // Explicitly upsert profile — safety net in case the DB trigger doesn't fire
  // (e.g. when email confirmation is required, the trigger may run on confirm, not signup)
  if (signUpData.user) {
    await supabase.from("profiles").upsert(
      {
        id: signUpData.user.id,
        username:
          username ||
          "user_" + signUpData.user.id.replace(/-/g, "").slice(0, 8),
        full_name: fullName || null,
      },
      { onConflict: "id" },
    );
  }

  return {
    ...authInitialState,
    success: "Account created. Check your email to confirm your account.",
  };
}

export async function signInAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = getStringValue(formData, "email");
  const password = getStringValue(formData, "password");

  if (!email || !password) {
    return { ...authInitialState, error: "Email and password are required." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { ...authInitialState, error: error.message };
  }

  redirect("/");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
