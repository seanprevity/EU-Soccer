"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { TeamStats } from "@epl/shared";
import { useGetLeagueTeamStatsQuery } from "@/state/api";
import { cn } from "@/lib/utils";
import { TeamLogo } from "./teamLogo";

type StatKey =
  | "gf"
  | "ga"
  | "xg"
  | "xga"
  | "shots"
  | "shotsOnTarget"
  | "possession"
  | "corners"
  | "cleanSheets"
  | "yellows"
  | "reds";

type Stat = {
  key: StatKey;
  label: string;
  title: string;
  lowerIsBetter?: boolean;
};

const STATS: Stat[] = [
  { key: "gf", label: "Goals", title: "Most goals" },
  {
    key: "ga",
    label: "Conceded",
    title: "Fewest conceded",
    lowerIsBetter: true,
  },
  { key: "xg", label: "xG", title: "Highest xG" },
  { key: "xga", label: "xGA", title: "Lowest xG against", lowerIsBetter: true },
  { key: "shots", label: "Shots", title: "Most shots" },
  {
    key: "shotsOnTarget",
    label: "Shots on target",
    title: "Most shots on target",
  },
  { key: "possession", label: "Possession", title: "Highest possession" },
  { key: "corners", label: "Corners", title: "Most corners" },
  { key: "cleanSheets", label: "Clean sheets", title: "Most clean sheets" },
  { key: "yellows", label: "Yellow cards", title: "Most yellow cards" },
  { key: "reds", label: "Red cards", title: "Most red cards" },
];

type RankedTeam = { name: string; value: number; rank: number };

// possession is stored as a sum over matches, so use the per-match average
function valueFor(team: TeamStats, key: StatKey): number {
  if (key === "possession") {
    if (team.played === 0) return 0;
    return team.possession / team.played;
  }
  return team[key];
}

function formatValue(key: StatKey, value: number): string {
  if (key === "xg" || key === "xga") return value.toFixed(1);
  if (key === "possession") return `${value.toFixed(0)}%`;
  return String(value);
}

// Older seasons have no xG or possession, so hide stats that are zero for everyone
function statHasData(teams: TeamStats[], key: StatKey): boolean {
  for (const team of teams) {
    if (team[key] > 0) return true;
  }
  return false;
}

// Best first; equal values share a rank, like the top players list
function rankTeams(teams: TeamStats[], stat: Stat): RankedTeam[] {
  const list = teams.map((team) => ({
    name: team.name,
    value: valueFor(team, stat.key),
  }));

  list.sort((a, b) => {
    if (stat.lowerIsBetter) return a.value - b.value;
    return b.value - a.value;
  });

  const ranked: RankedTeam[] = [];
  for (let i = 0; i < list.length; i++) {
    let rank = i + 1;
    const previous = ranked[i - 1];
    if (previous && previous.value === list[i].value) {
      rank = previous.rank;
    }
    ranked.push({ ...list[i], rank });
  }
  return ranked;
}

function teamHref(name: string): string {
  return `/team/${name.split(" ").join("_")}`;
}

// Mini card: the top 3 for one stat, click to see everyone
function StatCard({
  stat,
  ranked,
  onSelect,
}: {
  stat: Stat;
  ranked: RankedTeam[];
  onSelect: () => void;
}) {
  const topThree = ranked.slice(0, 3);

  return (
    <button
      type="button"
      onClick={onSelect}
      className="group flex w-full cursor-pointer flex-col overflow-hidden rounded-md border border-gray-200 bg-[#f8f8f8] text-left transition-colors hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:hover:bg-gray-600"
    >
      <span className="px-3 pt-3 pb-2 text-sm font-semibold text-[#38003c] dark:text-gray-200">
        {stat.title}
      </span>

      <ol className="flex flex-1 flex-col gap-1.5 px-3 pb-3">
        {topThree.map((entry) => (
          <li key={entry.name} className="flex items-center gap-2 text-sm">
            <span className="w-4 text-center text-xs font-bold text-gray-500 dark:text-gray-400">
              {entry.rank}
            </span>
            <TeamLogo team={entry.name} />
            <span className="min-w-0 flex-1 truncate text-gray-800 dark:text-gray-200">
              {entry.name}
            </span>
            <span className="font-semibold tabular-nums text-[#38003c] dark:text-gray-200">
              {formatValue(stat.key, entry.value)}
            </span>
          </li>
        ))}
      </ol>

      {/* Thin footer bar */}
      <span className="flex justify-end border-t border-gray-200 bg-gray-200/70 px-3 py-1 text-xs font-medium text-gray-600 transition-colors group-hover:text-[#38003c] dark:border-gray-600 dark:bg-gray-800 dark:text-gray-400 dark:group-hover:text-gray-200">
        See all →
      </span>
    </button>
  );
}

// Full ranking for one stat, with a picker for the others
function StatRanking({
  stat,
  ranked,
  stats,
  onSelect,
  onBack,
}: {
  stat: Stat;
  ranked: RankedTeam[];
  stats: Stat[];
  onSelect: (key: StatKey) => void;
  onBack: () => void;
}) {
  let maxValue = 0;
  for (const entry of ranked) {
    if (entry.value > maxValue) maxValue = entry.value;
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer rounded-3xl bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-800 transition-colors hover:bg-gray-200 sm:text-sm dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600/80"
        >
          ← All stats
        </button>
        <select
          value={stat.key}
          onChange={(e) => onSelect(e.target.value as StatKey)}
          aria-label="Stat"
          className="cursor-pointer rounded bg-gray-100 px-2 py-1.5 text-xs font-medium text-gray-800 hover:bg-gray-200 sm:text-sm dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
        >
          {stats.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
        <span className="ml-auto text-sm font-semibold text-[#38003c] dark:text-gray-200">
          {stat.title}
        </span>
      </div>

      <ol className="flex flex-col">
        {ranked.map((entry) => {
          let barWidth = 0;
          if (maxValue > 0) {
            barWidth = (entry.value / maxValue) * 100;
          }

          return (
            <li
              key={entry.name}
              className="flex items-center gap-3 border-b border-gray-200 px-2 py-2 text-sm last:border-b-0 dark:border-gray-700"
            >
              <span className="w-6 text-center font-bold tabular-nums text-gray-800 dark:text-gray-200">
                {entry.rank}
              </span>
              <Link
                href={teamHref(entry.name)}
                className="flex min-w-0 flex-1 items-center gap-2 no-underline transition-opacity hover:opacity-80"
              >
                <TeamLogo team={entry.name} size={24} />
                <span className="truncate font-medium text-black dark:text-gray-200">
                  {entry.name}
                </span>
              </Link>
              <div className="hidden h-1.5 w-32 overflow-hidden rounded-full bg-gray-200 sm:block dark:bg-gray-700">
                <div
                  className="h-full rounded-full bg-[#38003c] dark:bg-indigo-400"
                  style={{ width: `${barWidth}%` }}
                />
              </div>
              <span className="w-14 text-right font-semibold tabular-nums text-[#38003c] dark:text-gray-200">
                {formatValue(stat.key, entry.value)}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function LeagueTeamStats({
  league,
  season,
}: {
  league: string;
  season: string;
}) {
  const {
    data: teams,
    isLoading,
    isFetching,
  } = useGetLeagueTeamStatsQuery({ league, season });
  const [selectedKey, setSelectedKey] = useState<StatKey | null>(null);

  const stats = useMemo(() => {
    const list = teams ?? [];
    return STATS.filter((stat) => statHasData(list, stat.key));
  }, [teams]);

  const rankings = useMemo(() => {
    const byStat = new Map<StatKey, RankedTeam[]>();
    for (const stat of stats) {
      byStat.set(stat.key, rankTeams(teams ?? [], stat));
    }
    return byStat;
  }, [teams, stats]);

  // If the chosen stat has no data in this season (e.g. xG before 2017), show the overview
  const selectedStat = stats.find((stat) => stat.key === selectedKey);

  const heading = (
    <h2 className="mb-3 border-b border-gray-200 pb-1 text-lg font-semibold text-[#38003c] dark:border-gray-400 dark:text-gray-200">
      Team stats {season}
    </h2>
  );

  if (isLoading) {
    return (
      <section>
        {heading}
        <p className="py-4 text-center text-sm text-gray-500 dark:text-gray-200">
          Loading…
        </p>
      </section>
    );
  }

  if (!teams || teams.length === 0) {
    return (
      <section>
        {heading}
        <p className="py-4 text-center text-sm text-gray-500 dark:text-gray-200">
          No team stats for {season}.
        </p>
      </section>
    );
  }

  return (
    <section>
      {heading}
      <div className={cn("transition-opacity", isFetching && "opacity-50")}>
        {selectedStat && (
          <StatRanking
            stat={selectedStat}
            ranked={rankings.get(selectedStat.key) ?? []}
            stats={stats}
            onSelect={setSelectedKey}
            onBack={() => setSelectedKey(null)}
          />
        )}

        {!selectedStat && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {stats.map((stat) => (
              <StatCard
                key={stat.key}
                stat={stat}
                ranked={rankings.get(stat.key) ?? []}
                onSelect={() => setSelectedKey(stat.key)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
