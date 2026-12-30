import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { authCookieOptions, supabaseConfig } from "@/lib/supabase/config";

function hasAuthCookie(request: NextRequest): boolean {
  for (const cookie of request.cookies.getAll()) {
    if (cookie.name.startsWith("sb-")) return true;
  }
  return false;
}

// Runs before each page. Renews the session when its access token has expired,
// which is what keeps people signed in until they sign out.
export async function proxy(request: NextRequest) {
  if (!hasAuthCookie(request)) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const { url, key } = supabaseConfig();

  const supabase = createServerClient(url, key, {
    cookieOptions: authCookieOptions,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        // Give the new cookies to the page being rendered...
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });

        // ...and to the browser
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        // Stops a CDN from caching a response that contains someone's session
        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }
      },
    },
  });

  await supabase.auth.getClaims();

  return response;
}

export const config = {
  // Pages only: skip the auth routes, Next's own files, and anything with a file extension
  matcher: ["/((?!auth/|_next/|.*\\..*).*)"],
};
