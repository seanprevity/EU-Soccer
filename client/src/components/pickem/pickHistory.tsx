"use client";

import type { PickemHistoryPick } from "@epl/shared";
import { Check, Clock, X } from "lucide-react";
import { seasonLabel } from "@/components/matchHistory";
import { Button } from "@/components/ui/button";
import {
  formatKickoff,
  getResult,
  groupPicks,
  PICK_CHOICES,
} from "@/lib/pickem";
import { useGetPickemHistoryInfiniteQuery } from "@/state/api";
import { note } from "./matchweekSection";
import { PickButton } from "./pickButton";

function PickOutcome({ isCorrect }: { isCorrect: boolean | null }) {
  if (isCorrect === null) {
    return (
      <span className="flex items-center gap-1 font-semibold text-gray-600 dark:text-gray-300">
        <Clock aria-hidden="true" className="size-4" />
        Waiting
      </span>
    );
  }
  if (isCorrect) {
    return (
      <span className="flex items-center gap-1 font-semibold text-green-700 dark:text-green-400">
        <Check aria-hidden="true" className="size-4" />
        Right
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 font-semibold text-red-700 dark:text-red-300">
      <X aria-hidden="true" className="size-4" />
      Wrong
    </span>
  );
}

// The same three cards as on the Picks view, but only to look at
function PickRow({ pick }: { pick: PickemHistoryPick }) {
  const { homeTeam, awayTeam, homeScore, awayScore } = pick;
  const result = getResult(pick);

  return (
    <li className="py-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-gray-600 dark:text-gray-300">
        <time dateTime={pick.kickoff}>{formatKickoff(pick.kickoff)}</time>
        <div className="flex items-center gap-3">
          {result !== null && (
            <span className="font-semibold text-gray-900 tabular-nums dark:text-gray-100">
              Final score {homeScore}–{awayScore}
            </span>
          )}
          <PickOutcome isCorrect={pick.isCorrect} />
        </div>
      </div>

      <div
        role="group"
        aria-label={`${homeTeam} vs ${awayTeam}`}
        className="grid grid-cols-3 gap-2"
      >
        {PICK_CHOICES.map((choice) => (
          <PickButton
            key={choice}
            match={pick}
            choice={choice}
            record={null}
            isMine={choice === pick.pick}
            isCorrect={pick.isCorrect}
            result={result}
            isLocked
            isBusy={false}
          />
        ))}
      </div>
    </li>
  );
}

// The list of picks, newest first. Without a season or league, it includes them all.
export function PickHistory({
  season,
  league,
  showSeason,
}: {
  season?: string;
  league?: string;
  showSeason: boolean;
}) {
  // Fetched again on every visit, because matches are scored in the background
  const {
    currentData: history,
    isError,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useGetPickemHistoryInfiniteQuery(
    { season, league },
    { refetchOnMountOrArgChange: true },
  );

  const picks = history?.pages.flatMap((page) => page.picks) ?? [];

  return (
    <div className="mt-5">
      {!history && !isError && (
        <p role="status" className={note}>
          Loading…
        </p>
      )}

      {!history && isError && (
        <div role="alert" className={note}>
          <p className="mb-3">Couldn&apos;t load your picks.</p>
          <Button
            variant="outline"
            onClick={() => refetch()}
            className="cursor-pointer"
          >
            Try again
          </Button>
        </div>
      )}

      {groupPicks(picks).map((group) => (
        <div
          key={`${group.season}|${group.league}|${group.matchday}`}
          className="mt-4"
        >
          <h2 className="rounded-md bg-gray-100 px-3 py-1.5 text-sm font-semibold dark:bg-gray-700">
            {group.league} · Matchweek {group.matchday}
            {showSeason && ` · ${seasonLabel(Number(group.season))}`}
          </h2>
          <ul className="flex flex-col divide-y divide-gray-200 dark:divide-gray-700">
            {group.picks.map((pick) => (
              <PickRow key={`${pick.homeTeam}|${pick.awayTeam}`} pick={pick} />
            ))}
          </ul>
        </div>
      ))}

      {history && isFetchNextPageError && (
        <p
          role="alert"
          className="mt-3 text-center text-sm font-medium text-red-700 dark:text-red-300"
        >
          Couldn&apos;t load more picks. Try again.
        </p>
      )}

      {hasNextPage && (
        <div className="mt-3 flex justify-center">
          <Button
            variant="outline"
            disabled={isFetching}
            onClick={() => fetchNextPage()}
            className="cursor-pointer"
          >
            {isFetchingNextPage ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}
    </div>
  );
}
