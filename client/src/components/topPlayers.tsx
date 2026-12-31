"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useGetTopPlayersQuery } from "@/state/api";
import { getLogoFile } from "@/lib/utils";
import { TopPlayerCategory } from "@epl/shared";
import { teamHref } from "@/lib/links";
import Link from "next/link";

const TOP_PLAYER_CATEGORIES: {
  key: TopPlayerCategory;
  label: string;
  title: string;
}[] = [
  { key: "goals", label: "Goals", title: "Top Scorers" },
  { key: "assists", label: "Assists", title: "Top Assists" },
  { key: "saves", label: "Saves", title: "Most Saves" },
  { key: "yellow_cards", label: "Yellows", title: "Most Yellow Cards" },
  { key: "red_cards", label: "Reds", title: "Most Red Cards" },
];

// Top players for one league and season, with a category picker.
// Used on the home page sidebar and the league page.
export default function TopPlayers({
  league,
  season,
}: {
  league: string;
  season: string;
}) {
  const [category, setCategory] = useState<TopPlayerCategory>("goals");
  const activeCategory = TOP_PLAYER_CATEGORIES.find((c) => c.key === category);

  const { data: topPlayers, isFetching: isTopPlayersLoading } =
    useGetTopPlayersQuery({
      league,
      season,
      category,
    });

  // Sort and ranks top players
  const rankedPlayers = useMemo(() => {
    if (!topPlayers) return [];
    let rank = 1;
    return topPlayers.map((p, i) => {
      if (i > 0 && p.value < topPlayers[i - 1].value) rank = i + 1;
      return { ...p, rank };
    });
  }, [topPlayers]);

  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-gray-200 pb-1 dark:border-gray-400">
        <h3 className="truncate text-lg font-semibold text-[#38003c] dark:text-gray-200">
          {activeCategory?.title}
        </h3>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as TopPlayerCategory)}
          aria-label="Top players category"
          className="shrink-0 cursor-pointer rounded bg-gray-100 px-2 py-1 text-xs font-medium text-gray-800 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
        >
          {TOP_PLAYER_CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {isTopPlayersLoading ? (
        <p className="text-gray-500 dark:text-gray-200 text-sm text-center py-4">
          Loading…
        </p>
      ) : rankedPlayers.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-200 text-sm text-center py-4">
          No {activeCategory?.label.toLowerCase()} data for {season}.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {rankedPlayers.map((p) => (
            <div
              key={p.player}
              className="flex items-center justify-between bg-[#f8f8f8] dark:bg-gray-700 px-3 py-2 rounded-md"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="text-sm font-bold text-gray-800 dark:text-gray-200 w-5 text-center">
                  {p.rank}
                </span>
                <div className="relative w-[38px] h-[38px] flex-shrink-0 rounded-full overflow-hidden">
                  <Image
                    src={p.imageUrl || "/placeholder-player.svg"}
                    alt={`${p.player} picture`}
                    fill
                    className={`${p.imageUrl ? "scale-175" : "scale-100"} origin-top`}
                  />
                </div>
                <div className="flex min-w-0 flex-col leading-tight">
                  <span className="truncate font-medium text-sm text-gray-800 dark:text-gray-200">
                    {p.player}
                  </span>
                  <Link
                    href={teamHref(p.team)}
                    className="flex min-w-0 items-center gap-1 text-xs text-gray-500 no-underline hover:underline dark:text-gray-300"
                  >
                    <div className="relative w-[16px] h-[16px] flex-shrink-0">
                      <Image
                        src={`/${getLogoFile(p.team)}`}
                        alt=""
                        fill
                        className="object-contain"
                      />
                    </div>
                    <span className="truncate">{p.team}</span>
                  </Link>
                </div>
              </div>
              <div className="ml-2 flex shrink-0 flex-col items-end leading-tight">
                <span className="font-semibold text-[#38003c] dark:text-gray-200 text-sm tabular-nums">
                  {p.value}
                </span>
                {p.appearances != null && (
                  <span className="text-[10px] text-gray-500 dark:text-gray-400 tabular-nums">
                    {p.appearances} apps
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
