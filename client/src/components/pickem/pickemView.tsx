"use client";

import { useSearchParams } from "next/navigation";
import { SegmentedTabs } from "@/components/segmentedTabs";
import { pickemHref, pickemRecordHref } from "@/lib/links";
import { leagueFromParam } from "@/lib/pickem";
import { LEAGUES } from "@/lib/utils";
import { MatchweekSection } from "./matchweekSection";
import { RecordSection } from "./recordSection";

type View = "picks" | "record";

const VIEW_TABS: { key: View; label: string }[] = [
  { key: "picks", label: "Picks" },
  { key: "record", label: "My record" },
];
const LEAGUE_TABS = LEAGUES.map((league) => ({ key: league, label: league }));

// Next.js picks this up in useSearchParams, without a trip to the server
function openPage(href: string) {
  window.history.pushState(null, "", href);
}

function openLeague(league: string) {
  openPage(pickemHref(league));
}

export function PickemView() {
  const searchParams = useSearchParams();
  const league = leagueFromParam(searchParams.get("league"));
  const view: View = searchParams.get("view") === "record" ? "record" : "picks";

  function openView(next: View) {
    openPage(next === "record" ? pickemRecordHref(league) : pickemHref(league));
  }

  return (
    <div className="flex min-h-screen justify-center bg-gray-100 p-4 md:p-8 dark:bg-gray-950/30 dark:text-gray-100">
      <div className="flex w-full max-w-3xl flex-col gap-4">
        <h1 className="text-center text-2xl font-bold text-[#38003c] md:text-3xl dark:text-gray-200">
          Pick &apos;em
        </h1>

        <SegmentedTabs
          options={VIEW_TABS}
          value={view}
          onChange={openView}
          ariaLabel="View"
        />

        {view === "record" && (
          <RecordSection
            signInHref={`/login?next=${encodeURIComponent(pickemRecordHref(league))}`}
            onOpenPicks={() => openView("picks")}
          />
        )}

        {view === "picks" && (
          <>
            <p className="mx-auto max-w-xl text-center text-sm text-balance text-gray-600 dark:text-gray-300">
              Pick a winner or a draw for each match before it kicks off.
            </p>

            <SegmentedTabs
              options={LEAGUE_TABS}
              value={league}
              onChange={openLeague}
              ariaLabel="League"
              size="sm"
            />

            {/* The key starts each league afresh, on its own current matchweek */}
            <MatchweekSection key={league} league={league} />
          </>
        )}
      </div>
    </div>
  );
}
