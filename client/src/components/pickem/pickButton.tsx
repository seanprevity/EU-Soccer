import type { PickChoice, PickemMatch } from "@epl/shared";
import { Check } from "lucide-react";
import { TeamLogo } from "@/components/league/teamLogo";
import { choiceLabel } from "@/lib/pickem";
import { cn } from "@/lib/utils";

// One of a match's three results, with the share of people who picked it
export function PickButton({
  match,
  choice,
  isMine,
  isResult,
  isLocked,
  isBusy,
  onClick,
}: {
  match: PickemMatch;
  choice: PickChoice;
  isMine: boolean;
  isResult: boolean;
  isLocked: boolean;
  isBusy: boolean;
  onClick: () => void;
}) {
  const { home, draw, away } = match.counts;
  const total = home + draw + away;
  const label = choiceLabel(match, choice);

  return (
    <button
      type="button"
      aria-pressed={isMine}
      disabled={isLocked}
      // Not disabled while saving: that would take the focus away from keyboard users
      aria-disabled={isLocked || isBusy}
      onClick={onClick}
      className={cn(
        "flex min-w-0 flex-col items-center gap-1 rounded-md border-2 border-transparent bg-gray-100 px-1 py-2 text-xs text-gray-800 transition-colors sm:text-sm dark:bg-gray-700 dark:text-gray-200",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-500",
        !isLocked &&
          "cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600",
        isResult && "border-green-600 dark:border-green-400",
        isMine &&
          "bg-[#38003c] text-white hover:bg-[#38003c] dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-500",
      )}
    >
      {choice === "draw" ? (
        <span aria-hidden="true" className="h-6 text-base leading-6">
          =
        </span>
      ) : (
        // Hidden: its alt text would repeat the team name
        <span aria-hidden="true">
          <TeamLogo team={label} size={24} />
        </span>
      )}
      <span className="w-full text-center font-medium break-words">
        {label}
      </span>
      {total > 0 && (
        <span className="font-semibold tabular-nums">
          {Math.round((match.counts[choice] / total) * 100)}%
        </span>
      )}
      {isMine && <span>Your pick</span>}
      {isResult && (
        <span className="flex items-center gap-0.5 font-semibold">
          <Check aria-hidden="true" className="size-3.5" />
          Result
        </span>
      )}
    </button>
  );
}
