"use client";

import { useSearchParams } from "next/navigation";
import { SegmentedTabs } from "@/components/segmentedTabs";
import { pickemHref } from "@/lib/links";
import { leagueFromParam } from "@/lib/pickem";
import { LEAGUES } from "@/lib/utils";
import { MatchweekSection } from "./matchweekSection";

const LEAGUE_TABS = LEAGUES.map((league) => ({ key: league, label: league }));

// Next.js picks this up in useSearchParams, without a trip to the server
function openLeague(league: string) {
  window.history.pushState(null, "", pickemHref(league));
}

export function PickemView() {
  const league = leagueFromParam(useSearchParams().get("league"));

  return (
    <div className="flex min-h-screen justify-center bg-gray-100 p-4 md:p-8 dark:bg-gray-950/30 dark:text-gray-100">
      <div className="flex w-full max-w-3xl flex-col gap-4">
        <h1 className="text-center text-2xl font-bold text-[#38003c] md:text-3xl dark:text-gray-200">
          Pick &apos;em
        </h1>

        <SegmentedTabs
          options={LEAGUE_TABS}
          value={league}
          onChange={openLeague}
          ariaLabel="League"
          size="sm"
        />

        {/* The key starts each league afresh, on its own current matchweek */}
        <MatchweekSection key={league} league={league} />
      </div>
    </div>
  );
}
