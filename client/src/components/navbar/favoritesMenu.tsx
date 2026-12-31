"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useGetSessionQuery } from "@/state/api";
import { useFavorites } from "@/lib/useFavorites";
import { getLeagueFile, getLogoFile } from "@/lib/utils";
import Dropdown from "./dropdown";
import { ChevronDown, Star } from "./icons";

type Item = { name: string; href: string; logo: string };

function toSlug(name: string): string {
  return name.split(" ").join("_");
}

function ItemLink({ item }: { item: Item }) {
  return (
    <Link
      href={item.href}
      className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] text-gray-800 no-underline hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-700"
    >
      {/* White circle, so dark logos stay visible in dark mode */}
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white">
        <span className="relative size-4.5">
          <Image
            src={item.logo}
            alt=""
            fill
            sizes="18px"
            className="object-contain"
          />
        </span>
      </span>
      <span className="truncate">{item.name}</span>
    </Link>
  );
}

// One dropdown of favorites. `title` is "Teams" or "Leagues".
function FavoritesMenu({ title, items }: { title: string; items: Item[] }) {
  const pathname = usePathname();
  const { data: user } = useGetSessionQuery();
  const kind = title.toLowerCase();

  return (
    <Dropdown
      label={`Favorite ${kind}`}
      trigger={
        <>
          <Star className="hidden size-3.5 sm:block" />
          {title}
          <ChevronDown className="hidden size-3 transition-transform group-aria-expanded:rotate-180 sm:block" />
        </>
      }
      triggerClassName="group flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white aria-expanded:bg-white/10 sm:text-[13px]"
    >
      <p className="px-2.5 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
        Favorite {kind}
      </p>

      {!user && (
        <p className="px-2.5 pb-2 text-[13px] text-gray-600 dark:text-gray-300">
          <Link
            href={`/login?next=${encodeURIComponent(pathname)}`}
            className="font-semibold text-[#38003c] underline underline-offset-2 dark:text-indigo-300"
          >
            Sign in
          </Link>{" "}
          to save your favorite {kind}.
        </p>
      )}

      {user && items.length === 0 && (
        <p className="px-2.5 pb-2 text-[13px] text-gray-500 dark:text-gray-400">
          None yet
        </p>
      )}

      {user && items.length > 0 && (
        <div className="max-h-80 overflow-y-auto">
          {items.map((item) => (
            <ItemLink key={item.name} item={item} />
          ))}
        </div>
      )}
    </Dropdown>
  );
}

export function FavoriteTeamsMenu() {
  const favorites = useFavorites();
  const items = favorites.teams.map((name) => ({
    name,
    href: `/team/${toSlug(name)}`,
    logo: `/${getLogoFile(name)}`,
  }));

  return <FavoritesMenu title="Teams" items={items} />;
}

export function FavoriteLeaguesMenu() {
  const favorites = useFavorites();
  const items = favorites.leagues.map((name) => ({
    name,
    href: `/league/${toSlug(name)}`,
    logo: getLeagueFile(name),
  }));

  return <FavoritesMenu title="Leagues" items={items} />;
}
