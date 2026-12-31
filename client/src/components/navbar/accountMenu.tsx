"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useGetSessionQuery } from "@/state/api";
import Dropdown from "./dropdown";

export default function AccountMenu() {
  const pathname = usePathname();
  const { data: user, isLoading } = useGetSessionQuery();

  // Holds the space while loading, so the navbar doesn't jump
  if (isLoading) {
    return <div className="size-7 rounded-full bg-white/15" />;
  }

  if (!user) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent(pathname)}`}
        className="whitespace-nowrap rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-[#38003c] no-underline transition-colors hover:bg-white/90 sm:px-3 sm:text-[13px] dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-400"
      >
        Sign in
      </Link>
    );
  }

  return (
    <Dropdown
      label="Your account"
      trigger={user.name.charAt(0).toUpperCase()}
      triggerClassName="flex size-7 cursor-pointer items-center justify-center rounded-full bg-white text-xs font-bold text-[#38003c] ring-white/40 transition hover:ring-3 aria-expanded:ring-3 dark:bg-indigo-500 dark:text-white"
    >
      <div className="border-b border-gray-200 px-2.5 pb-2 pt-1 dark:border-gray-700">
        <p className="truncate text-[13px] font-semibold text-gray-900 dark:text-gray-100">
          {user.name}
        </p>
        <p className="truncate text-xs text-gray-500 dark:text-gray-400">
          {user.email}
        </p>
      </div>
      <form action="/auth/logout" method="post" className="mt-1">
        <button
          type="submit"
          className="w-full cursor-pointer rounded-md px-2.5 py-1.5 text-left text-[13px] text-gray-800 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-700"
        >
          Sign out
        </button>
      </form>
    </Dropdown>
  );
}
