"use client";

import type { PickChoice, PickemMatch } from "@epl/shared";
import { choiceLabel, PICK_CHOICES } from "@/lib/pickem";
import { useGetMatchPicksQuery } from "@/state/api";

// Who picked what, grouped by result. Only rendered when opened, so that's when it loads.
export function MatchPicks({
  id,
  league,
  match,
}: {
  id: string;
  league: string;
  match: PickemMatch;
}) {
  const { homeTeam, awayTeam, counts } = match;
  const {
    currentData: picks,
    isError,
    isFetching,
    refetch,
  } = useGetMatchPicksQuery({ league, homeTeam, awayTeam });

  const names: Record<PickChoice, string[]> = { home: [], draw: [], away: [] };
  for (const { username, pick } of picks ?? []) names[pick].push(username);

  const total = counts.home + counts.draw + counts.away;
  // The API sends a limited number of names
  const isCutShort =
    picks !== undefined && !isFetching && picks.length < total;

  return (
    <div
      id={id}
      className="mt-2 rounded-md bg-gray-100 p-3 text-xs sm:text-sm dark:bg-gray-700"
    >
      {!picks && isFetching && <p role="status">Loading picks…</p>}

      {!picks && isError && !isFetching && (
        <p role="alert">
          Couldn&apos;t load the picks.{" "}
          <button
            type="button"
            onClick={refetch}
            className="cursor-pointer font-medium underline underline-offset-2"
          >
            Try again
          </button>
        </p>
      )}

      {picks?.length === 0 && <p>Nobody has picked this match yet.</p>}

      {picks && picks.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {PICK_CHOICES.map((choice) => (
            <div key={choice} className="min-w-0">
              <h3 className="font-semibold break-words">
                {choiceLabel(match, choice)}
              </h3>
              <ul className="mt-1 max-h-60 overflow-y-auto">
                {names[choice].map((name) => (
                  <li key={name} className="break-all">
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {isCutShort && picks.length > 0 && (
        <p className="mt-2">
          Showing {picks.length} of {total} picks.
        </p>
      )}
    </div>
  );
}
