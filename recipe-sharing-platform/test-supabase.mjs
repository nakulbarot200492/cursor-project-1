import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://qiikelmwuxrnsyvtcgij.supabase.co";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_gEH4hVRQ6Bml___DhCZkRw_nSoxqDUr";

const supabase = createClient(url, anonKey);

async function test() {
  try {
    const { data, error } = await supabase.auth.getUser();
    console.log("Data:", data);
    console.log("Error:", error);
  } catch (err) {
    console.error("Caught exception:", err);
  }
}

test();
