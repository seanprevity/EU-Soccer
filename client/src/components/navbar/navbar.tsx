"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
        className="relative mx-auto flex h-(--navbar-height) max-w-[1464px] items-center gap-1 px-4 sm:gap-2 md:px-8"
      >
        <Link
          href="/"
          className="mr-auto min-w-0 truncate text-sm font-bold tracking-tight text-white no-underline transition-opacity hover:opacity-85 sm:text-base"
        >
          EU Football Stats
        </Link>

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
