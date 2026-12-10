"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { UpcomingMatch } from "@epl/shared";
import { useGetUpcomingMatchesQuery } from "@/state/api";
import Image from "next/image";
import { getLogoFile } from "@/lib/utils";

type FixtureDay = { day: string; matches: UpcomingMatch[] };

function groupByDay(matches: UpcomingMatch[] | undefined, league: string) {
  const leagueMatches: UpcomingMatch[] = [];
  for (const match of matches ?? []) {
    if (match.league === league && match.matchDate) {
      leagueMatches.push(match);
    }
  }

  leagueMatches.sort((a, b) => a.matchDate!.localeCompare(b.matchDate!));

  const days: FixtureDay[] = [];
  for (const match of leagueMatches) {
    const day = new Date(match.matchDate!).toDateString();
    const lastDay = days[days.length - 1];

    if (lastDay && lastDay.day === day) {
      lastDay.matches.push(match);
    } else {
      days.push({ day, matches: [match] });
    }
  }
  return days;
}

function formatDay(day: string): string {
  return new Date(day).toLocaleDateString([], {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function TeamLogo({ team }: { team: string }) {
  return (
    <div className="relative h-[20px] w-[20px] shrink-0">
      <Image
        src={`/${getLogoFile(team)}`}
        alt={`${team} logo`}
        fill
        className="object-contain"
      />
    </div>
  );
}

export function UpcomingFixtures({ league }: { league: string }) {
  const { data: matches, isLoading } = useGetUpcomingMatchesQuery();
  const days = useMemo(() => groupByDay(matches, league), [matches, league]);

  return (
    <section>
      <h2 className="mb-3 border-b border-gray-200 pb-1 text-lg font-semibold text-[#38003c] dark:border-gray-400 dark:text-gray-200">
        Upcoming fixtures
      </h2>

      {isLoading && (
        <p className="py-4 text-center text-sm text-gray-500 dark:text-gray-200 md:col-span-2">
          Loading…
        </p>
      )}

      {!isLoading && days.length === 0 && (
        <p className="py-4 text-center text-sm text-gray-500 dark:text-gray-200 md:col-span-2">
          No fixtures in the next 10 days.
        </p>
      )}

      <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
        {days.map(({ day, matches: dayMatches }) => (
          <div key={day}>
            <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {formatDay(day)}
            </h3>
            <div className="flex flex-col gap-2">
              {dayMatches.map((match) => (
                <Link
                  key={match.id}
                  href={`/match/${match.id}`}
                  className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-md bg-[#f8f8f8] px-3 py-2 text-sm no-underline transition-colors hover:bg-gray-100 dark:bg-gray-700 dark:hover:bg-gray-600"
                >
                  <span className="flex min-w-0 items-center justify-end gap-1.5">
                    <span className="truncate text-right font-medium text-gray-800 dark:text-gray-200">
                      {match.homeTeam}
                    </span>
                    <TeamLogo team={match.homeTeam} />
                  </span>

                  <span className="rounded bg-white px-1.5 py-0.5 text-xs font-semibold tabular-nums text-[#38003c] dark:bg-gray-800 dark:text-gray-200">
                    {new Date(match.matchDate!).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>

                  <span className="flex min-w-0 items-center gap-1.5">
                    <TeamLogo team={match.awayTeam} />
                    <span className="truncate font-medium text-gray-800 dark:text-gray-200">
                      {match.awayTeam}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
