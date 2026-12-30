import type { CookieOptionsWithName } from "@supabase/ssr";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

// Read when called, not on import, so the build doesn't need these values
export function supabaseConfig() {
  return {
    url: requireEnv("SUPABASE_URL"),
    key: requireEnv("SUPABASE_PUBLISHABLE_KEY"),
  };
}

export const authCookieOptions: CookieOptionsWithName = {
  httpOnly: true, // JavaScript in the browser can't read the session
  secure: process.env.NODE_ENV === "production", // HTTPS only, except locally
  sameSite: "lax", // not sent with POSTs coming from other sites
  path: "/",
  // ".eu-soccer.com" in production, so api.eu-soccer.com receives it too. Unset locally.
  domain: process.env.COOKIE_DOMAIN || undefined,
};
