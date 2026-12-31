import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();

  // "local" signs out this device only. The default would sign out every device.
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) {
    console.error("Sign-out error", error);
  }
  return NextResponse.redirect(`${request.nextUrl.origin}/login`, 303);
}
