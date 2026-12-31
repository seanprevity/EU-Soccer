import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { safePath } from "@/lib/safePath";

// Google sends the user back here with a one-time code, which we swap for a session
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=1`);
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error("Could not finish Google sign-in", error);
    return NextResponse.redirect(`${origin}/login?error=1`);
  }
  const cookieStore = await cookies();
  const next = safePath(cookieStore.get("auth_next")?.value, origin);
  cookieStore.delete({ name: "auth_next", path: "/auth" });

  return NextResponse.redirect(`${origin}${next}`);
}
