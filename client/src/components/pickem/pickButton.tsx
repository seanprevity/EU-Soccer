import type { PickChoice, PickemMatch } from "@epl/shared";
import { Check } from "lucide-react";
import { TeamLogo } from "@/components/league/teamLogo";
import { matchColorsOnDark } from "@/lib/array";
import { choiceLabel } from "@/lib/pickem";
import { cn } from "@/lib/utils";

// The team's color, strongest in the top middle and fading out downwards and to the corners
function glow(color: string): string {
  return `radial-gradient(ellipse 75% 65% at 50% 0%, ${color}b3, ${color}40 50%, transparent)`;
}

// One of a match's three results, with the share of people who picked it
export function PickButton({
  match,
  choice,
  record,
  isMine,
  result,
  isLocked,
  isBusy,
  onClick,
}: {
  match: PickemMatch;
  choice: PickChoice;
  record?: string; // "12W 3D 4L", once loaded
  isMine: boolean;
  result: PickChoice | null; // null until the match has finished
  isLocked: boolean;
  isBusy: boolean;
  onClick: () => void;
}) {
  const { home, draw, away } = match.counts;
  const total = home + draw + away;
  const percentage =
    total === 0 ? 0 : Math.round((match.counts[choice] / total) * 100);
  const label = choiceLabel(match, choice);
  const colors = matchColorsOnDark(match.homeTeam, match.awayTeam);

  return (
    <button
      type="button"
      aria-pressed={isMine}
      disabled={isLocked}
      // Not disabled while saving: that would take the focus away from keyboard users
      aria-disabled={isLocked || isBusy}
      onClick={onClick}
      style={
        choice === "draw" ? undefined : { backgroundImage: glow(colors[choice]) }
      }
      className={cn(
        "flex min-w-0 flex-col items-center gap-1 rounded-md border-2 border-transparent bg-[#101318] bg-origin-border px-1 py-2 text-xs text-gray-200 transition-colors sm:text-sm",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-500",
        !isLocked && "cursor-pointer hover:bg-[#1b2029]",
        isMine && "border-indigo-400",
      )}
    >
      {choice !== "draw" && (
        // Hidden: its alt text would repeat the team name
        <span aria-hidden="true">
          <TeamLogo team={label} size={24} />
        </span>
      )}
      {/* Takes the spare height, so the percentages line up across the three buttons */}
      <span className="flex w-full flex-1 items-center justify-center text-center font-medium">
        <span className="min-w-0 break-words">{label}</span>
      </span>
      {choice !== "draw" && (
        // The space keeps the line's height until the records have loaded
        <span className="text-[11px] text-gray-400 tabular-nums sm:text-xs">
          {record ?? "\u00A0"}
        </span>
      )}
      <span className="tabular-nums">{percentage}% picked</span>
      {result !== null && (
        // Invisible on the other two, which keeps the percentages level
        <span
          className={cn(
            "flex items-center gap-0.5 font-semibold text-green-400",
            choice !== result && "invisible",
          )}
        >
          <Check aria-hidden="true" className="size-3.5" />
          Result
        </span>
      )}
    </button>
  );
}
