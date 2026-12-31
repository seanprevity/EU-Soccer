import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { safePath } from "@/lib/safePath";

// Starts Google sign-in: saves a one-time PKCE code in a cookie, then sends the user to Google
export async function POST(request: NextRequest) {
  const { origin } = request.nextUrl;
  const form = await request.formData();
  const next = safePath(form.get("next")?.toString(), origin);

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback` },
  });

  if (error || !data.url) {
    console.error("Could not start Google sign-in", error);
    return NextResponse.redirect(`${origin}/login?error=1`, 303);
  }

  // Remember the page to return to while the user is away at Google
  const cookieStore = await cookies();
  cookieStore.set("auth_next", next, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/auth",
    maxAge: 10 * 60,
  });

  return NextResponse.redirect(data.url, 303);
}
