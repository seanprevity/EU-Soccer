import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Tells the navbar who is signed in, without exposing any tokens to the browser
export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();

  let user = null;
  if (data) {
    const { sub, email = "", user_metadata } = data.claims;
    user = { id: sub, email, name: user_metadata?.full_name ?? email };
  }

  return NextResponse.json(
    { user },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
