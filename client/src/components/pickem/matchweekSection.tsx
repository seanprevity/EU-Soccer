"use client";

import { useState } from "react";
import type { Matchweek, MyPick } from "@epl/shared";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { countCorrect, findMyPick, getRecords } from "@/lib/pickem";
import { genCurrentSeason } from "@/lib/utils";
import {
  useGetMatchweekQuery,
  useGetMyPicksQuery,
  useGetProfileQuery,
  useGetSessionQuery,
  useGetStandingsQuery,
} from "@/state/api";
import { MatchRow } from "./matchRow";

const NO_PICKS: MyPick[] = [];

export const card =
  "w-full rounded-lg bg-white p-3 shadow-md md:p-5 dark:bg-gray-800";
export const note = "py-4 text-center text-sm text-gray-600 dark:text-gray-300";

function MatchweekNav({
  matchweek,
  onChange,
}: {
  matchweek: Matchweek;
  onChange: (matchday: number) => void;
}) {
  const { matchday, matchdays } = matchweek;
  if (matchday === null) return null;

  // matchdays is in order, but can have gaps
  let previous: number | null = null;
  let next: number | null = null;
  for (const day of matchdays) {
    if (day < matchday) previous = day;
    if (day > matchday && next === null) next = day;
  }

  return (
    <nav
      aria-label="Matchweek"
      className="flex items-center justify-center gap-3"
    >
      <Button
        variant="ghost"
        size="icon"
        aria-label="Previous matchweek"
        disabled={previous === null}
        onClick={() => previous !== null && onChange(previous)}
        className="cursor-pointer"
      >
        <ChevronLeft />
      </Button>
      <h2 className="text-lg font-semibold text-[#38003c] dark:text-gray-200">
        Matchweek {matchday}
      </h2>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Next matchweek"
        disabled={next === null}
        onClick={() => next !== null && onChange(next)}
        className="cursor-pointer"
      >
        <ChevronRight />
      </Button>
    </nav>
  );
}

// One league's matchweek: loads everything the rows need, then shows them
export function MatchweekSection({ league }: { league: string }) {
  // undefined: whichever matchweek the API says is current
  const [requested, setRequested] = useState<number>();

  // currentData, not data: data keeps the previous matchweek while the next one loads
  const matchweekQuery = useGetMatchweekQuery({ league, matchday: requested });
  const matchweek = matchweekQuery.currentData;
  const matchday = matchweek?.matchday ?? null;

  const sessionQuery = useGetSessionQuery();
  const user = sessionQuery.data;
  const profileQuery = useGetProfileQuery(undefined, { skip: !user });
  const picksQuery = useGetMyPicksQuery(
    { league, matchday: matchday ?? 0 },
    { skip: !user || matchday === null },
  );

  // Not in the list below: the page works without the records
  const { currentData: standings } = useGetStandingsQuery({
    league,
    season: genCurrentSeason(),
  });

  const queries = [matchweekQuery, sessionQuery, profileQuery, picksQuery];
  const failed = queries.filter((q) => q.isError && !q.currentData);

  function retry() {
    for (const query of failed) query.refetch();
  }

  if (failed.length > 0) {
    return (
      <section className={card}>
        <div role="alert" className={note}>
          <p className="mb-3">Couldn&apos;t load the matches.</p>
          <Button variant="outline" onClick={retry} className="cursor-pointer">
            Try again
          </Button>
        </div>
      </section>
    );
  }

  // Wait for my picks too, so the highlights don't appear late
  const needsPicks = Boolean(user) && matchday !== null;
  const isLoading =
    !matchweek ||
    sessionQuery.isLoading ||
    (Boolean(user) && !profileQuery.currentData) ||
    (needsPicks && !picksQuery.currentData);

  if (isLoading) {
    return (
      <section className={card}>
        <p role="status" className={note}>
          Loading…
        </p>
      </section>
    );
  }

  const myPicks = picksQuery.currentData ?? NO_PICKS;
  const username = profileQuery.currentData?.username ?? null;
  const records = getRecords(standings ?? []);
  const { correct, scored } = countCorrect(matchweek.matches, myPicks);

  return (
    <section className={card}>
      <MatchweekNav matchweek={matchweek} onChange={setRequested} />

      {scored > 0 && (
        <p className="mt-2 text-center text-sm font-semibold">
          {correct} - {scored - correct}
        </p>
      )}

      {matchday === null || matchweek.matches.length === 0 ? (
        <p className={note}>No matches to pick right now.</p>
      ) : (
        <ul className="mt-3 flex flex-col divide-y divide-gray-200 dark:divide-gray-700">
          {matchweek.matches.map((match) => (
            <MatchRow
              key={`${matchday}|${match.homeTeam}|${match.awayTeam}`}
              league={league}
              matchday={matchday}
              match={match}
              myPick={findMyPick(myPicks, match)}
              isSignedIn={Boolean(user)}
              username={username}
              isRefreshing={matchweekQuery.isFetching || picksQuery.isFetching}
              records={records}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
