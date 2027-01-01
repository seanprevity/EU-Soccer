"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Trophy } from "lucide-react";
import AccountMenu from "./accountMenu";
import { FavoriteLeaguesMenu, FavoriteTeamsMenu } from "./favoritesMenu";
import SearchBar from "./searchBar";
import { SegmentedTabs } from "@/components/segmentedTabs";
import { setPriority } from "@/state";
import { useAppDispatch, useAppSelector } from "@/state/redux";

// Switches the home page between the matches and the table
function HomeTabs({ className }: { className?: string }) {
  const dispatch = useAppDispatch();
  const priority = useAppSelector((state) => state.global.priority);

  return (
    <SegmentedTabs
      ariaLabel="Home view"
      variant="navbar"
      size="sm"
      className={className}
      options={[
        { key: "upcoming", label: "Upcoming Matches" },
        { key: "table", label: "Table Statistics" },
      ]}
      value={priority}
      onChange={(next) => dispatch(setPriority(next))}
    />
  );
}

// Only the icon on phones, where there isn't room for the words
function PickemLink({ isCurrent }: { isCurrent: boolean }) {
  return (
    <Link
      href="/pickem"
      aria-label="Pick 'em"
      aria-current={isCurrent ? "page" : undefined}
      className="mr-auto flex h-7 shrink-0 items-center gap-1.5 rounded-md bg-white/10 px-1.5 text-[13px] font-medium text-white/85 no-underline transition-colors hover:bg-gray-950 hover:text-white sm:px-2"
    >
      <Trophy aria-hidden="true" className="size-4 sm:size-3.5" />
      <span className="hidden sm:inline">Pick &apos;em</span>
    </Link>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";

  // The sign-in page stands on its own
  if (pathname === "/login") return null;

  return (
    // data-navbar sets --navbar-height in globals.css, for other sticky bars to sit below
    <header
      data-navbar
      className="sticky top-0 z-50 border-b border-white/10 bg-[#38003c]/95 shadow-sm backdrop-blur dark:border-gray-700/60 dark:bg-gray-900/90"
    >
      <nav
        aria-label="Main"
        className="relative mx-auto flex h-(--navbar-height) max-w-[1464px] items-center gap-0.5 px-3 sm:gap-2 sm:px-4 md:px-8"
      >
        <Link
          href="/"
          className="min-w-0 truncate text-sm font-bold tracking-tight text-white no-underline transition-opacity hover:opacity-85 sm:text-base"
        >
          EU Football Stats
        </Link>
        <PickemLink isCurrent={pathname === "/pickem"} />

        {isHome && (
          <HomeTabs className="absolute left-1/2 hidden -translate-x-1/2 xl:flex" />
        )}

        <SearchBar />
        <FavoriteTeamsMenu />
        <FavoriteLeaguesMenu />
        <AccountMenu />
      </nav>

      {/* Too narrow for one row: the tabs go underneath */}
      {isHome && (
        <div className="px-2 pb-2 xl:hidden">
          <HomeTabs />
        </div>
      )}
    </header>
  );
}
