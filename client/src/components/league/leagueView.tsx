"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import LeagueTable from "@/components/leagueTable";
import TopPlayers from "@/components/topPlayers";
import {
  cn,
  generateSeasons,
  genCurrentSeason,
  getCountryFile,
  getLeagueCountry,
  getLeagueFile,
} from "@/lib/utils";
import { StandingType } from "@/lib/liveStandings";
import { UpcomingFixtures } from "./upcomingFixtures";
import { LeagueTeamStats } from "./leagueTeamStats";
import FavoriteButton from "../favoriteButton";

type Tab = "fixtures" | "table" | "stats";

const TABS: { key: Tab; label: string }[] = [
  { key: "fixtures", label: "Fixtures" },
  { key: "table", label: "Table" },
  { key: "stats", label: "Team stats" },
];

const STANDING_TYPES: StandingType[] = ["TOTAL", "HOME", "AWAY"];

const card = "w-full rounded-lg bg-white p-3 shadow-md md:p-5 dark:bg-gray-800";

export function LeagueView({ league }: { league: string }) {
  const [season, setSeason] = useState(genCurrentSeason());
  const [type, setType] = useState<StandingType>("TOTAL");
  const [tab, setTab] = useState<Tab>("table");
  const seasons = generateSeasons();
  const isCurrentSeason = season === genCurrentSeason();
  const router = useRouter();
  const country = getLeagueCountry(league);

  // Go back if there's history (came from another page), otherwise home
  function goBack() {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  }

  // Fixtures only exist for the current season
  const visibleTabs = TABS.filter(
    (t) => t.key !== "fixtures" || isCurrentSeason,
  );
  let activeTab = tab;
  if (activeTab === "fixtures" && !isCurrentSeason) {
    activeTab = "table";
  }

  return (
    <div className="relative flex min-h-screen justify-center bg-gray-100 p-4 md:p-8 dark:bg-gray-950/30 dark:text-gray-100">
      {/* Same back button as the team page: in the corner on wider screens, its own row on phones */}
      <Button
        variant="ghost"
        size="sm"
        onClick={goBack}
        className="absolute top-4 left-4 z-20 hidden cursor-pointer items-center gap-1 text-sm font-medium sm:flex sm:text-base dark:text-gray-100 dark:hover:bg-gray-700"
      >
        <ArrowLeft className="size-4" />
        Back
      </Button>

      <div className="flex w-full max-w-[1400px] flex-col gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={goBack}
          className="flex cursor-pointer items-center gap-1 self-start text-sm font-medium sm:hidden dark:text-gray-100 dark:hover:bg-gray-700"
        >
          <ArrowLeft className="size-4" />
          Back
        </Button>

        {/* Header: league logo, name and season */}
        <div className="flex flex-wrap items-center justify-center gap-3 px-1">
          <div className="relative size-10 shrink-0 md:size-12">
            <Image
              src={getLeagueFile(league)}
              alt={`${league} logo`}
              fill
              className="object-contain"
            />
          </div>
          <h1 className="text-2xl font-bold text-[#38003c] md:text-3xl dark:text-gray-200">
            {league}
          </h1>
          <FavoriteButton kind="leagues" name={league} />
          {country && (
            <div
              className="relative h-6 w-8 shrink-0 md:h-7 md:w-10"
              title={country}
            >
              <Image
                src={getCountryFile(country)}
                alt={`${country} flag`}
                fill
                className="rounded-sm object-contain"
              />
            </div>
          )}
          <select
            value={season}
            onChange={(e) => setSeason(e.target.value)}
            aria-label="Season"
            className="cursor-pointer rounded border-none bg-white px-3 py-2 font-medium text-gray-800 shadow-sm dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
          >
            {seasons.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Tabs */}
        <nav
          role="tablist"
          aria-label="League sections"
          className="flex justify-center gap-1 border-b border-gray-300 px-1 dark:border-gray-700"
        >
          {visibleTabs.map((t) => {
            const isActive = t.key === activeTab;
            return (
              <button
                key={t.key}
                role="tab"
                aria-selected={isActive}
                onClick={() => setTab(t.key)}
                className={cn(
                  "-mb-px cursor-pointer border-b-2 px-4 py-2 text-sm font-semibold transition-colors duration-150",
                  isActive &&
                    "border-[#38003c] text-[#38003c] dark:border-indigo-400 dark:text-gray-100",
                  !isActive &&
                    "border-transparent text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200",
                )}
              >
                {t.label}
              </button>
            );
          })}
        </nav>

        {activeTab === "fixtures" && (
          <section className={card}>
            <UpcomingFixtures league={league} />
          </section>
        )}

        {activeTab === "table" && (
          <section className={cn(card, "flex flex-col gap-6 lg:flex-row")}>
            <div className="min-w-0 flex-1">
              <div className="flex gap-2 pb-2.5">
                {STANDING_TYPES.map((t) => {
                  const label = t.charAt(0) + t.substring(1).toLowerCase();
                  const isActive = type === t;
                  return (
                    <button
                      key={t}
                      onClick={() => setType(t)}
                      className={cn(
                        "cursor-pointer rounded-3xl px-3 py-2 text-xs font-medium transition-colors duration-150 sm:text-sm",
                        isActive &&
                          "bg-white text-gray-900 shadow-sm dark:bg-gray-900 dark:text-white",
                        !isActive &&
                          "bg-gray-100 text-gray-800 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600/80",
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <LeagueTable league={league} season={season} type={type} />
            </div>

            <div className="w-full shrink-0 border-gray-200 lg:w-[280px] lg:border-l lg:pl-6 dark:border-gray-700">
              <TopPlayers league={league} season={season} />
            </div>
          </section>
        )}

        {activeTab === "stats" && (
          <section className={card}>
            <LeagueTeamStats league={league} season={season} />
          </section>
        )}
      </div>
    </div>
  );
}
