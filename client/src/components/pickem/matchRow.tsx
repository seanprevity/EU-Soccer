"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PickChoice, PickemMatch } from "@epl/shared";
import { Check, Lock, X } from "lucide-react";
import { hasKickedOff, useHasKickedOff } from "@/hooks/useHasKickedOff";
import { pickemHref } from "@/lib/links";
import {
  choiceLabel,
  getErrorMessage,
  getResult,
  PICK_CHOICES,
} from "@/lib/pickem";
import { useSetPickMutation } from "@/state/api";
import { PickButton } from "./pickButton";
import { UsernameDialog } from "./usernameDialog";

// In the visitor's own time zone
function formatKickoff(kickoff: string): string {
  return new Date(kickoff).toLocaleString([], {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function MatchStatus({
  match,
  isLocked,
}: {
  match: PickemMatch;
  isLocked: boolean;
}) {
  if (getResult(match) !== null) {
    return (
      <span className="font-semibold text-gray-900 dark:text-gray-100">
        Final score {match.homeScore}–{match.awayScore}
      </span>
    );
  }
  if (!isLocked) return null;
  return (
    <span className="flex items-center gap-1">
      <Lock aria-hidden="true" className="size-3.5" />
      Picks locked
    </span>
  );
}

function MyResult({ isCorrect }: { isCorrect: boolean }) {
  if (isCorrect) {
    return (
      <span className="flex items-center gap-1 font-semibold text-green-700 dark:text-green-400">
        <Check aria-hidden="true" className="size-4" />
        You got it right
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 font-semibold text-red-700 dark:text-red-300">
      <X aria-hidden="true" className="size-4" />
      You got it wrong
    </span>
  );
}

export function MatchRow({
  league,
  matchday,
  match,
  myPick,
  isSignedIn,
  username,
  isRefreshing,
  records,
}: {
  league: string;
  matchday: number;
  match: PickemMatch;
  myPick: PickChoice | null;
  isSignedIn: boolean;
  username: string | null;
  isRefreshing: boolean;
  records: Map<string, string>; // by team
}) {
  const router = useRouter();
  const { fixtureId, homeTeam, awayTeam } = match;

  // The shared key keeps "still saving" true if the row is closed and reopened meanwhile
  const [setPick, { isLoading: isSaving }] = useSetPickMutation({
    fixedCacheKey: `pick|${league}|${homeTeam}|${awayTeam}`,
  });
  const [error, setError] = useState<string | null>(null);
  // What they clicked before having a username. Saved once they've chosen one.
  const [waitingPick, setWaitingPick] = useState<PickChoice | null>(null);

  const started = useHasKickedOff(match.kickoff);
  const result = getResult(match);
  const isLocked =
    match.isLocked || started || result !== null || fixtureId === null;
  // A refresh in progress would overwrite a pick made now
  const isBusy = isSaving || isRefreshing;

  async function savePick(to: PickChoice | null) {
    if (fixtureId === null) return;
    setError(null);
    try {
      await setPick({
        league,
        matchday,
        fixtureId,
        homeTeam,
        awayTeam,
        from: myPick,
        to,
      }).unwrap();
    } catch (failure) {
      setError(getErrorMessage(failure, "Couldn't save your pick. Try again."));
    }
  }

  function handleClick(choice: PickChoice) {
    // The clock is checked again, in case it passed kick-off within the last second
    if (isBusy || isLocked || hasKickedOff(match.kickoff)) return;

    if (!isSignedIn) {
      router.push(`/login?next=${encodeURIComponent(pickemHref(league))}`);
      return;
    }
    if (username === null) {
      setWaitingPick(choice);
      return;
    }
    // Clicking the current pick removes it
    void savePick(choice === myPick ? null : choice);
  }

  function handleUsernameSaved() {
    if (waitingPick !== null) void savePick(waitingPick);
  }

  return (
    <li className="py-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-gray-600 dark:text-gray-300">
        <time dateTime={match.kickoff}>{formatKickoff(match.kickoff)}</time>
        <MatchStatus match={match} isLocked={isLocked} />
      </div>

      <div
        role="group"
        aria-label={`${homeTeam} vs ${awayTeam}`}
        className="grid grid-cols-3 gap-2"
      >
        {PICK_CHOICES.map((choice) => (
          <PickButton
            key={choice}
            match={match}
            choice={choice}
            record={records.get(choiceLabel(match, choice))}
            isMine={choice === myPick}
            result={result}
            isLocked={isLocked}
            isBusy={isBusy}
            onClick={() => handleClick(choice)}
          />
        ))}
      </div>

      {error && (
        <p
          role="alert"
          className="mt-2 text-sm font-medium text-red-700 dark:text-red-300"
        >
          {error}
        </p>
      )}

      {waitingPick !== null && (
        <UsernameDialog
          title="Choose a username"
          submitLabel="Save and pick"
          onSaved={handleUsernameSaved}
          onClose={() => setWaitingPick(null)}
        />
      )}

      {result !== null && myPick !== null && (
        <div className="mt-2 flex justify-center text-xs">
          <MyResult isCorrect={myPick === result} />
        </div>
      )}
    </li>
  );
}
