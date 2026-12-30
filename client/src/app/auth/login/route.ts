import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Starts Google sign-in: saves a one-time PKCE code in a cookie, then sends the user to Google
export async function POST(request: NextRequest) {
  const { origin } = request.nextUrl;
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback` },
  });

  if (error || !data.url) {
    console.error("Could not start Google sign-in", error);
    return NextResponse.redirect(`${origin}/login?error=1`, 303);
  }
  return NextResponse.redirect(data.url, 303);
}
