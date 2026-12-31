"use client";

import { useState } from "react";
import Image from "next/image";
import { generateSeasons, LEAGUES, getLeagueFile, cn } from "@/lib/utils";
import { useAppSelector } from "@/state/redux";
import { useDispatch } from "react-redux";
import { setLeague, setSeason } from "@/state";
import { StandingType } from "@/lib/liveStandings";
import LeagueTable from "@/components/leagueTable";
import TopPlayers from "@/components/topPlayers";
import Link from "next/link";
import { leagueHref } from "@/lib/links";

export default function Table() {
  const dispatch = useDispatch();
  const priority = useAppSelector((state) => state.global.priority);
  const league = useAppSelector((state) => state.global.league);
  const season = useAppSelector((state) => state.global.season);
  const [type, setType] = useState<StandingType>("TOTAL");
  const seasons = generateSeasons();

  const showTopPlayers = priority === "table";

  return (
    <section
      className={`w-full bg-white dark:bg-gray-800 rounded-lg shadow-md p-3 md:p-5 flex flex-col lg:flex-row gap-6 transition-all duration-500`}
    >
      {/* LHS: Standings Table */}
      <div className="@container min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 pb-2.5">
          <select
            value={league}
            onChange={(e) => dispatch(setLeague(e.target.value))}
            className="flex-1 cursor-pointer rounded border-none bg-white px-3 py-2 font-medium text-gray-800 sm:flex-none dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
          >
            {LEAGUES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <select
            value={season}
            onChange={(e) => dispatch(setSeason(e.target.value))}
            className="flex-1 cursor-pointer rounded border-none bg-white px-3 py-2 font-medium text-gray-800 sm:flex-none dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
          >
            {seasons.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <div className="flex w-full gap-2 sm:w-auto">
            {(["TOTAL", "HOME", "AWAY"] as const).map((t) => {
              const label = t.charAt(0) + t.substring(1).toLowerCase();
              return (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={cn(
                    "flex-1 cursor-pointer rounded-3xl px-3 py-2 text-xs font-medium transition-colors duration-150 sm:flex-none sm:text-sm",
                    type === t
                      ? "bg-white text-gray-900 shadow-sm dark:bg-gray-900 dark:text-white dark:ring-gray-500"
                      : "bg-gray-100 text-gray-800 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600/80",
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Link
              href={leagueHref(league)}
              className="flex items-center gap-2 no-underline transition-opacity hover:opacity-80"
            >
              <div
                className="relative size-7 shrink-0 md:size-9"
                title={league}
              >
                <Image
                  src={getLeagueFile(league)}
                  alt={`${league} logo`}
                  fill
                  className="object-contain"
                />
              </div>
              <span
                className={cn(
                  "whitespace-nowrap font-semibold text-[#38003c] dark:text-gray-200",
                  league === "Premier League"
                    ? "hidden text-sm md:text-base @min-[641px]:inline"
                    : "text-base md:text-lg",
                )}
              >
                {league}
              </span>
            </Link>
          </div>
        </div>

        <LeagueTable league={league} season={season} type={type} />
      </div>

      {/* RHS: Top Scorers */}
      <div
        inert={!showTopPlayers}
        className={cn(
          "w-full shrink-0 overflow-hidden motion-reduce:transition-none lg:w-[280px]",
          "transition-[width,margin,opacity,transform] duration-500 ease-[cubic-bezier(0.45,0,0.55,1)]",
          showTopPlayers
            ? "translate-x-0 opacity-100"
            : "translate-x-10 opacity-0 max-lg:hidden lg:-ml-6 lg:w-0",
        )}
      >
        <div className="w-full lg:w-[280px]">
          <TopPlayers league={league} season={season} />
        </div>
      </div>
    </section>
  );
}
