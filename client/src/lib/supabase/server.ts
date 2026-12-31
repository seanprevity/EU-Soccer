import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { authCookieOptions, supabaseConfig } from "./config";

// For server components and route handlers. Create a new one for every request.
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  const { url, key } = supabaseConfig();

  return createServerClient(url, key, {
    cookieOptions: authCookieOptions,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server components can't set cookies. proxy.ts has already refreshed the session.
        }
      },
    },
  });
}
