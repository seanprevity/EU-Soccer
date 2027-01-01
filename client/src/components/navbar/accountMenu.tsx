"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { User } from "lucide-react";
import { UsernameDialog } from "@/components/pickem/usernameDialog";
import { useGetSessionQuery } from "@/state/api";
import Dropdown from "./dropdown";

const triggerClass =
  "flex size-7 cursor-pointer items-center justify-center rounded-full bg-white text-xs font-bold text-[#38003c] ring-white/40 transition hover:ring-3 aria-expanded:ring-3 dark:bg-indigo-500 dark:text-white";

const itemClass =
  "block w-full cursor-pointer rounded-md px-2.5 py-1.5 text-left text-[13px] text-gray-800 no-underline hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-700";

function PrivacyLink() {
  return (
    <Link href="/privacy" className={itemClass}>
      Privacy policy
    </Link>
  );
}

export default function AccountMenu() {
  const pathname = usePathname();
  const { data: user, isLoading } = useGetSessionQuery();
  const [isChangingUsername, setIsChangingUsername] = useState(false);

  // Holds the space while loading, so the navbar doesn't jump
  if (isLoading) {
    return <div className="size-7 rounded-full bg-white/15" />;
  }

  if (!user) {
    return (
      <Dropdown
        label="Account menu"
        trigger={<User aria-hidden className="size-4" />}
        triggerClassName={triggerClass}
      >
        <Link
          href={`/login?next=${encodeURIComponent(pathname)}`}
          className={`${itemClass} font-semibold`}
        >
          Sign in
        </Link>
        <PrivacyLink />
      </Dropdown>
    );
  }

  return (
    <>
      <Dropdown
        label="Your account"
        trigger={user.name.charAt(0).toUpperCase()}
        triggerClassName={triggerClass}
      >
        <div className="border-b border-gray-200 px-2.5 pb-2 pt-1 dark:border-gray-700">
          <p className="truncate text-[13px] font-semibold text-gray-900 dark:text-gray-100">
            {user.name}
          </p>
          <p className="truncate text-xs text-gray-500 dark:text-gray-400">
            {user.email}
          </p>
        </div>
        <div className="mt-1">
          <button
            type="button"
            onClick={() => setIsChangingUsername(true)}
            className={itemClass}
          >
            Change username
          </button>
          <PrivacyLink />
        </div>
        <form action="/auth/logout" method="post">
          <button type="submit" className={itemClass}>
            Sign out
          </button>
        </form>
      </Dropdown>

      {/* Outside the dropdown, which closes when something in it is clicked */}
      {isChangingUsername && (
        <UsernameDialog
          title="Change username"
          submitLabel="Save"
          onClose={() => setIsChangingUsername(false)}
        />
      )}
    </>
  );
}
