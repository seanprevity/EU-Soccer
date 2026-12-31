"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import AccountMenu from "./accountMenu";
import { FavoriteLeaguesMenu, FavoriteTeamsMenu } from "./favoritesMenu";
import { ChevronUp, MenuLines } from "./icons";
import { cn } from "@/lib/utils";

export default function Navbar() {
  const pathname = usePathname();
  const [isHidden, setIsHidden] = useState(false);

  // The sign-in page stands on its own
  if (pathname === "/login") return null;

  // Hidden: just the three lines, floating over the page so they take up no space
  if (isHidden) {
    return (
      <button
        type="button"
        onClick={() => setIsHidden(false)}
        aria-label="Show navigation bar"
        title="Show navigation bar"
        className={cn(
          "absolute left-0 top-0 z-40 flex size-6 cursor-pointer items-center justify-center text-gray-500 transition-colors hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100",
          pathname === "/" && "md:left-4 md:top-6 md:size-7",
        )}
      >
        <MenuLines className="size-4 md:size-5" />
      </button>
    );
  }

  return (
    <header className="relative z-40 bg-[#38003c] shadow-md dark:border-b dark:border-gray-800 dark:bg-gray-950">
      <nav
        aria-label="Main"
        className="flex h-11 items-center gap-1 px-2 sm:gap-2 md:px-4"
      >
        <button
          type="button"
          onClick={() => setIsHidden(true)}
          aria-label="Hide navigation bar"
          title="Hide navigation bar"
          className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-white/75 transition-colors hover:bg-white/10 hover:text-white"
        >
          <ChevronUp className="size-4.5" />
        </button>

        <Link
          href="/"
          className="mr-auto min-w-0 truncate text-sm font-bold tracking-tight text-white no-underline transition-opacity hover:opacity-85 sm:text-base"
        >
          EU Football Stats
        </Link>

        <FavoriteTeamsMenu />
        <FavoriteLeaguesMenu />
        <AccountMenu />
      </nav>
    </header>
  );
}
