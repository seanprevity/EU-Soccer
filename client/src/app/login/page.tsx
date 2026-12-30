import type { Metadata } from "next";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Sign in" };

type Props = { searchParams: Promise<{ error?: string }> };

const button =
  "w-full cursor-pointer rounded-md bg-[#38003c] px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 dark:bg-indigo-500";

export default async function LoginPage({ searchParams }: Props) {
  const { error } = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  const email = data?.claims.email;

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 p-4 dark:bg-gray-950/30">
      <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-md dark:bg-gray-800">
        <h1 className="mb-4 text-xl font-bold text-[#38003c] dark:text-gray-200">
          {data ? "Your account" : "Sign in"}
        </h1>

        {error && (
          <p
            role="alert"
            className="mb-4 text-sm text-red-600 dark:text-red-400"
          >
            Sign-in didn&apos;t work. Please try again.
          </p>
        )}

        {data && (
          <form action="/auth/logout" method="post">
            <p className="mb-4 text-sm text-gray-700 dark:text-gray-300">
              Signed in as {email}
            </p>
            <button type="submit" className={button}>
              Sign out
            </button>
          </form>
        )}

        {!data && (
          <form action="/auth/login" method="post">
            <button type="submit" className={button}>
              Continue with Google
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
