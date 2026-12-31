import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getLeagueFile, LEAGUES } from "@/lib/utils";

export const metadata: Metadata = { title: "Sign in" };

type Props = { searchParams: Promise<{ error?: string; next?: string }> };

// SVG paths for the icon beside each feature (24x24, drawn as outlines)
const FEATURES = [
  {
    text: "Select your favorite teams/leagues",
    icon: "M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8L3.5 9.7l5.9-.9L12 3.5z",
  },
  {
    text: "Play pick 'em against friends",
    icon: "M5 12.5l4.5 4.5L19 7.5",
  },
];

function LeagueLogos() {
  return (
    <div className="mb-6 flex justify-center gap-2.5">
      {LEAGUES.map((league) => (
        <div
          key={league}
          title={league}
          className="flex size-11 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-gray-200 dark:ring-gray-600"
        >
          <div className="relative size-7">
            <Image
              src={getLeagueFile(league)}
              alt={league}
              fill
              sizes="28px"
              className="object-contain"
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function SignInForm({ next }: { next: string }) {
  return (
    <>
      <LeagueLogos />

      <h1 className="text-center text-2xl font-bold tracking-tight text-[#38003c] dark:text-gray-100">
        EU Football Stats
      </h1>
      <p className="mt-2 text-center text-sm text-balance text-gray-600 dark:text-gray-400">
        Fixtures, results, tables and team statistics for Europe&apos;s top
        leagues.
      </p>
      <p className="mt-5 text-center text-sm font-medium text-gray-800 dark:text-gray-200">
        Sign in so you can:
      </p>

      <ul className="mt-4 mb-6 flex flex-col gap-3">
        {FEATURES.map((feature) => (
          <li
            key={feature.text}
            className="flex items-center gap-3 text-sm text-gray-800 dark:text-gray-200"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#38003c]/10 text-[#38003c] dark:bg-indigo-400/15 dark:text-indigo-300">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
              >
                <path d={feature.icon} />
              </svg>
            </span>
            {feature.text}
          </li>
        ))}
      </ul>

      <form action="/auth/login" method="post">
        <input type="hidden" name="next" value={next} />
        <button
          type="submit"
          className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-800 shadow-sm transition hover:bg-gray-50 hover:shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38003c] dark:focus-visible:outline-indigo-400"
        >
          <Image src="/google.svg" alt="" width={20} height={20} />
          Continue with Google
        </button>
      </form>

      <p className="mt-4 text-center text-xs text-balance text-gray-500 dark:text-gray-400">
        You&apos;ll stay signed in on this device until you sign out.
      </p>
    </>
  );
}

function Account({ name, email }: { name: string; email: string }) {
  return (
    <div className="flex flex-col items-center text-center">
      <div
        aria-hidden="true"
        className="mb-4 flex size-16 items-center justify-center rounded-full bg-[#38003c] text-2xl font-semibold text-white dark:bg-indigo-500"
      >
        {name.charAt(0).toUpperCase()}
      </div>
      <h1 className="max-w-full truncate text-xl font-bold text-gray-900 dark:text-gray-100">
        {name}
      </h1>
      <p className="mb-6 max-w-full truncate text-sm text-gray-600 dark:text-gray-400">
        {email}
      </p>

      <form action="/auth/logout" method="post" className="w-full">
        <button
          type="submit"
          className="w-full cursor-pointer rounded-lg bg-gray-100 px-4 py-3 text-sm font-semibold text-gray-800 transition-colors hover:bg-gray-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38003c] dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600 dark:focus-visible:outline-indigo-400"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}

export default async function LoginPage({ searchParams }: Props) {
  const { error, next = "/" } = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();

  const email = data?.claims.email ?? "";
  const name = data?.claims.user_metadata?.full_name ?? email;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-linear-to-b from-[#38003c]/15 to-gray-100 to-60% p-4 dark:from-indigo-950/70 dark:to-gray-900">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl shadow-[#38003c]/10 sm:p-8 dark:bg-gray-800 dark:shadow-black/30">
        {error && (
          <p
            role="alert"
            className="mb-5 rounded-lg bg-red-50 px-3 py-2 text-center text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"
          >
            Sign-in didn&apos;t work. Please try again.
          </p>
        )}

        {data && <Account name={name} email={email} />}
        {!data && <SignInForm next={next} />}
      </div>

      <div className="flex gap-5 text-sm text-gray-600 dark:text-gray-400">
        <Link
          href="/"
          className="underline underline-offset-2 hover:text-gray-900 dark:hover:text-gray-200"
        >
          Back
        </Link>
        <Link
          href="/privacy"
          className="underline underline-offset-2 hover:text-gray-900 dark:hover:text-gray-200"
        >
          Privacy policy
        </Link>
      </div>
    </main>
  );
}
