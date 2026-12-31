"use client";

import Link from "next/link";
import Image from "next/image";
import {
  useGetLiveMatchesQuery,
  useGetPastMatchesQuery,
  useGetUpcomingHead2HeadQuery,
  useGetUpcomingMatchesQuery,
} from "@/state/api";
import {
  getLogoFile,
  normalizeTeams,
  LEAGUES,
  getLeagueFile,
  getLeagueCountry,
  cn,
  getResultColors,
} from "@/lib/utils";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMatchesByDate } from "@/hooks/useMatchesByDate";
import { PastMatchesList } from "./pastMatches";
import { useAppSelector } from "@/state/redux";
import { useDispatch } from "react-redux";
import { setMatchDate } from "@/state";
import { edgeFor, matchColors } from "@/lib/array";
import { H2H, LiveMatch, UpcomingMatch, MatchPreview } from "@epl/shared";
import { LiveDot } from "@/components/liveBadges";
import { RedCardBadge } from "@/lib/uiUtils";
import { Star } from "lucide-react";
import { leagueHref } from "@/lib/links";
import { useFavorites, useFavoritesLoading } from "@/lib/useFavorites";
import FavoriteMark from "@/components/favoriteMark";
import { ChevronDown } from "@/components/navbar/icons";

function TeamBlock({ team, reds = 0 }: { team: string; reds?: number }) {
  return (
    <div className="flex flex-col items-center gap-1 w-2/5 font-semibold text-sm text-gray-800 dark:text-gray-300 text-center">
      <div className="relative w-6 h-6">
        <Image
          src={`/${getLogoFile(team)}`}
          alt={`${team} logo`}
          fill
          className="object-contain"
        />
        <RedCardBadge count={reds} />
      </div>
      <span>
        {team} <FavoriteMark kind="teams" name={team} />
      </span>
    </div>
  );
}

function redCardsFor(match: LiveMatch, side: "home" | "away"): number {
  let fromEvents = 0;
  for (const event of match.events ?? []) {
    if (event.side !== side) continue;
    if (event.kind === "red" || event.kind === "second_yellow") fromEvents++;
  }

  const stored = (side === "home" ? match.hr : match.ar) ?? 0;
  return Math.max(fromEvents, stored);
}

function LiveMatchCard({ match }: { match: LiveMatch }) {
  const isHalfTime = match.status === "STATUS_HALFTIME";
  const colors = getResultColors("live");

  let statusText = `Live · ${match.clock ?? ""}`;
  if (isHalfTime) statusText = "Half time";

  return (
    <Link
      href={`/live/${match.espnId}`}
      className="block overflow-hidden rounded-md no-underline shadow-sm dark:bg-gray-700/15"
    >
      <div
        className={cn(
          "@container relative p-4 transition hover:bg-gray-100 dark:hover:bg-gray-700",
          colors.gradient,
        )}
      >
        <div
          className={cn(
            "absolute left-0 top-1/2 z-10 h-[55%] w-3 -translate-x-1/2 -translate-y-1/2 rounded-r-md",
            colors.rectangle,
          )}
        />

        <div className="mb-2 flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-orange-600 dark:text-orange-400">
          <LiveDot />
          {statusText}
        </div>

        <div className="flex items-center justify-between">
          <TeamBlock team={match.homeTeam} reds={redCardsFor(match, "home")} />
          <span className="mx-2 shrink-0 whitespace-nowrap text-lg font-bold tabular-nums text-gray-900 dark:text-white @xs:text-xl @sm:text-2xl">
            {match.homeScore} – {match.awayScore}
          </span>
          <TeamBlock team={match.awayTeam} reds={redCardsFor(match, "away")} />
        </div>
      </div>
    </Link>
  );
}

function UpcomingMatchCard({
  match: m,
  h2h,
  h2hLoading,
}: {
  match: UpcomingMatch;
  h2h: H2H | undefined;
  h2hLoading: boolean;
}) {
  const winsFor = (team: string) =>
    h2h ? (h2h.team1 === team ? h2h.team1Wins : h2h.team2Wins) : null;

  const homeWins = winsFor(m.homeTeam) ?? 0;
  const awayWins = winsFor(m.awayTeam) ?? 0;
  const draws = h2h?.draws ?? 0;
  const total = homeWins + draws + awayWins;
  const colors = matchColors(m.homeTeam, m.awayTeam);

  const segments = [
    { key: "home", count: homeWins, color: colors.home.bg },
    { key: "draw", count: draws, color: null },
    { key: "away", count: awayWins, color: colors.away.bg },
  ];

  return (
    <Link href={`/match/${m.id}`} className="no-underline">
      <div className="px-3 py-2.5 rounded-md bg-[#f8f8f8] dark:bg-gray-700/40 transition-transform duration-200 ease-in-out hover:-translate-y-[2px] hover:shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <TeamBlock team={m.homeTeam} />
          <span className="mx-2 shrink-0 whitespace-nowrap text-sm font-semibold tabular-nums text-gray-700 dark:text-gray-200">
            {new Date(m.matchDate).toLocaleTimeString([], {
              hour: "numeric",
              minute: "2-digit",
            })}
          </span>
          <TeamBlock team={m.awayTeam} />
        </div>

        {/* Head to head */}
        <div className="rounded bg-white px-2.5 py-1.5 dark:bg-gray-700">
          {h2hLoading ? (
            <p className="text-center text-[0.7rem] text-gray-400 dark:text-gray-200">
              Loading H2H…
            </p>
          ) : total === 0 ? (
            <p className="text-center text-[0.7rem] text-gray-500 dark:text-gray-300">
              First meeting
            </p>
          ) : (
            <>
              <p className="text-center text-[0.65rem] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-300">
                Head to head
              </p>
              <div className="mb-1 grid grid-cols-3 items-center text-[0.7rem] text-gray-500 dark:text-gray-300">
                <span className="flex min-w-0 items-center gap-1">
                  <Image
                    src={`/${getLogoFile(m.homeTeam)}`}
                    alt={`${m.homeTeam} logo`}
                    width={20}
                    height={20}
                    className="h-5 w-5 shrink-0 object-contain"
                  />
                  <span className="text-sm font-bold tabular-nums text-gray-900 dark:text-white">
                    {homeWins}
                  </span>
                  <span className="truncate">
                    {homeWins === 1 ? "Win" : "Wins"}
                  </span>
                </span>
                <span className="flex items-center justify-center gap-1">
                  <span className="text-sm font-bold tabular-nums text-gray-900 dark:text-white">
                    {draws}
                  </span>
                  <span>{draws === 1 ? "Draw" : "Draws"}</span>
                </span>
                <span className="flex min-w-0 items-center justify-end gap-1">
                  <span className="text-sm font-bold tabular-nums text-gray-900 dark:text-white">
                    {awayWins}
                  </span>
                  <span className="truncate">
                    {awayWins === 1 ? "Win" : "Wins"}
                  </span>
                  <Image
                    src={`/${getLogoFile(m.awayTeam)}`}
                    alt={`${m.awayTeam} logo`}
                    width={20}
                    height={20}
                    className="h-5 w-5 shrink-0 object-contain"
                  />
                </span>
              </div>
              <div
                className="flex h-1.5 gap-1"
                role="img"
                aria-label={`${m.homeTeam} ${homeWins} wins, ${draws} draws, ${m.awayTeam} ${awayWins} wins`}
              >
                {segments.map((s) =>
                  s.count > 0 ? (
                    <div
                      key={s.key}
                      className={cn(
                        "min-w-0 rounded-full",
                        s.color
                          ? edgeFor(s.color)
                          : "bg-gray-300 dark:bg-gray-400",
                      )}
                      style={{
                        flexGrow: s.count,
                        flexBasis: 0,
                        ...(s.color && { backgroundColor: s.color }),
                      }}
                    />
                  ) : null,
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}

// Favorite leagues first, by name. The rest keep their usual order.
function sortLeagues(favoriteLeagues: string[]): string[] {
  const favorites = LEAGUES.filter((league) =>
    favoriteLeagues.includes(league),
  );
  const others = LEAGUES.filter((league) => !favoriteLeagues.includes(league));
  favorites.sort((a, b) => a.localeCompare(b));
  return [...favorites, ...others];
}

function LeagueTitle({ league }: { league: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Link
        href={leagueHref(league)}
        className="flex min-w-0 items-center gap-2 no-underline transition-opacity hover:opacity-80"
      >
        <div className="relative h-8 w-8 flex-shrink-0">
          <Image
            src={getLeagueFile(league)}
            alt=""
            fill
            className="object-contain"
          />
        </div>
        <span className="flex min-w-0 flex-col">
          <span className="flex min-w-0 items-center gap-2 leading-tight">
            <span className="truncate">{league}</span>
            <FavoriteMark kind="leagues" name={league} />
          </span>
          <span className="truncate pl-2 text-xs font-normal text-gray-500 dark:text-gray-400">
            {getLeagueCountry(league)}
          </span>
        </span>
      </Link>
    </span>
  );
}

function FavoritesTitle() {
  return (
    <span className="flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center">
        <Star className="size-6 fill-current text-amber-500 dark:text-amber-400" />
      </span>
      Favorites
    </span>
  );
}

// One collapsible group: finished matches, then live, then upcoming. Nothing if it has none.
function MatchGroup({
  name,
  title,
  finished,
  inPlay,
  scheduled,
  h2hMap,
  h2hLoading,
  isOpen,
  onToggle,
}: {
  name: string; // read out by screen readers
  title: React.ReactNode;
  finished: MatchPreview[];
  inPlay: LiveMatch[];
  scheduled: UpcomingMatch[];
  h2hMap: Map<string, H2H>;
  h2hLoading: boolean;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const count = finished.length + inPlay.length + scheduled.length;
  if (count === 0) return null;

  return (
    <div>
      <div
        className={cn(
          "flex items-center justify-between gap-3",
          isOpen && "mb-2",
        )}
      >
        <h2 className="min-w-0 text-xl font-bold text-[#38003c] dark:text-gray-300">
          {title}
        </h2>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          aria-label={`${name}, ${count} ${count === 1 ? "match" : "matches"}`}
          title={isOpen ? "Hide matches" : "Show matches"}
          className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-sm font-semibold tabular-nums text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-100"
        >
          {count}
          <ChevronDown
            className={cn(
              "size-5 transition-transform duration-200",
              isOpen && "rotate-180",
            )}
          />
        </button>
      </div>

      {isOpen && (
        <div className="flex flex-col gap-3">
          {finished.length > 0 && <PastMatchesList matches={finished} />}
          {inPlay.map((match) => (
            <LiveMatchCard key={match.espnId} match={match} />
          ))}
          {scheduled.map((m) => (
            <UpcomingMatchCard
              key={m.id}
              match={m}
              h2h={h2hMap.get(normalizeTeams(m.homeTeam, m.awayTeam))}
              h2hLoading={h2hLoading}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function Matches() {
  const {
    data: upcomingMatches,
    isLoading: isUpcomingLoading,
    refetch: refetchUpcoming,
  } = useGetUpcomingMatchesQuery();
  const {
    data: pastMatches,
    isLoading: isPastLoading,
    refetch: refetchPast,
  } = useGetPastMatchesQuery();
  const { data: liveMatches } = useGetLiveMatchesQuery(undefined, {
    pollingInterval: 30_000,
  });

  const { data: h2hData, isFetching: isH2HFetching } =
    useGetUpcomingHead2HeadQuery(
      { ids: upcomingMatches?.map((m) => m.id) },
      { skip: !upcomingMatches?.length },
    );

  const dispatch = useDispatch();
  const selectedDate = useAppSelector((state) => state.global.matchDate);

  // Each list keeps its own type: no casts, no union
  const past = useMatchesByDate(pastMatches, selectedDate);
  const upcoming = useMatchesByDate(upcomingMatches, selectedDate);

  const dateBarRef = useRef<HTMLDivElement>(null);
  const activeDateRef = useRef<HTMLButtonElement>(null);
  const hasScrolled = useRef(false);

  useEffect(() => {
    const bar = dateBarRef.current;
    const btn = activeDateRef.current;
    if (!bar || !btn) return;
    bar.scrollTo({
      left: btn.offsetLeft - bar.clientWidth / 2 + btn.offsetWidth / 2,
      behavior: hasScrolled.current ? "smooth" : "instant",
    });
    hasScrolled.current = true;
  }, [selectedDate]);

  const h2hMap = useMemo(() => {
    const map = new Map<string, H2H>();
    for (const h of h2hData ?? []) {
      if (h.team1 && h.team2) map.set(normalizeTeams(h.team1, h.team2), h);
    }
    return map;
  }, [h2hData]);

  const dateRange = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Array.from({ length: 17 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() + i - 7);
      return d;
    });
  }, []);

  const todayKey = new Date().toDateString();
  const selectedKey = new Date(selectedDate).toDateString();
  // Live matches for the selected day, grouped by league
  const live = useMemo(() => {
    const byLeague: Record<string, LiveMatch[]> = {};
    const fixtures = new Set<string>(); // "Home|Away", used to hide them from upcoming
    let count = 0;

    for (const match of liveMatches ?? []) {
      if (new Date(match.kickoff).toDateString() !== selectedKey) continue;

      if (!byLeague[match.league]) byLeague[match.league] = [];
      byLeague[match.league].push(match);
      fixtures.add(`${match.homeTeam}|${match.awayTeam}`);
      count++;
    }

    return { byLeague, fixtures, count };
  }, [liveMatches, selectedKey]);

  // When a match goes live or finishes, the other two lists are out of date
  const liveIds = (liveMatches ?? [])
    .map((match) => match.espnId)
    .sort()
    .join(",");
  const previousLiveIds = useRef<string | null>(null);

  useEffect(() => {
    const changed =
      previousLiveIds.current !== null && previousLiveIds.current !== liveIds;
    if (changed) {
      refetchPast();
      refetchUpcoming();
    }
    previousLiveIds.current = liveIds;
  }, [liveIds, refetchPast, refetchUpcoming]);
  const dayStart = (d: Date | string) => {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x.getTime();
  };
  const daysFromToday = Math.round(
    (dayStart(selectedDate) - dayStart(new Date())) / 86_400_000,
  );
  const emptyMessage =
    daysFromToday < 0
      ? "No matches were played."
      : daysFromToday === 0
        ? "No matches today."
        : "No matches scheduled.";

  // Waits for favorites too, so the list doesn't reorder itself after it appears
  const isFavoritesLoading = useFavoritesLoading();
  const isLoading = isUpcomingLoading || isPastLoading || isFavoritesLoading;

  const favorites = useFavorites();
  const leagues = sortLeagues(favorites.leagues);

  const leagueGroups = leagues.map((league) => ({
    league,
    finished: past.byLeague[league],
    inPlay: live.byLeague[league] ?? [],
    // A match that has gone live is still in the upcoming list for a while, so skip it there
    scheduled: upcoming.byLeague[league].filter(
      (match) => !live.fixtures.has(`${match.homeTeam}|${match.awayTeam}`),
    ),
  }));

  // Kept here rather than in each group, so it survives changing the day
  const [collapsed, setCollapsed] = useState<string[]>([]);

  function toggleGroup(name: string) {
    if (collapsed.includes(name)) {
      setCollapsed(collapsed.filter((item) => item !== name));
    } else {
      setCollapsed([...collapsed, name]);
    }
  }

  function hasFavoriteTeam(match: { homeTeam: string; awayTeam: string }) {
    return (
      favorites.teams.includes(match.homeTeam) ||
      favorites.teams.includes(match.awayTeam)
    );
  }

  return (
    <section className="w-full max-w-full p-4 md:p-6 bg-white dark:bg-gray-800 rounded-lg shadow-md lg:flex lg:h-full lg:flex-col">
      <h1 className="shrink-0 text-xl font-bold text-center text-gray-800 dark:text-gray-200 mb-5 border-b-2 border-[#38003c] dark:border-gray-400 pb-2">
        Matches
      </h1>

      {/* --- Date Selector --- */}
      <div
        ref={dateBarRef}
        className="relative mb-4 flex shrink-0 gap-2 overflow-x-auto pb-2 scrollbar-thin"
      >
        {dateRange.map((date) => {
          const dateStr = date.toISOString();
          const isToday = date.toDateString() === todayKey;
          const isActive = date.toDateString() === selectedKey;
          return (
            <button
              key={dateStr}
              ref={isActive ? activeDateRef : undefined}
              onClick={() => dispatch(setMatchDate(dateStr))}
              className={`px-3 py-1 rounded-md border text-sm font-medium transition-colors cursor-pointer flex flex-col items-center ${
                isActive
                  ? "bg-[#38003c] dark:bg-gray-700 text-white dark:text-gray-200 border-[#38003c] dark:border-gray-700 dark:hover:bg-gray-600"
                  : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-gray-900"
              }`}
            >
              {isToday ? (
                <>
                  <span>Today</span>
                  <span>{date.getDate()}</span>
                  <span>
                    {date.toLocaleString("en-GB", { month: "short" })}
                  </span>
                </>
              ) : (
                date
                  .toLocaleDateString("en-GB", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  })
                  .replace(",", "")
              )}
            </button>
          );
        })}
      </div>

      <div
        className="flex flex-col gap-4 overflow-y-auto pr-2 
        [&::-webkit-scrollbar]:w-[2px] 
        [&::-webkit-scrollbar-track]:bg-[#f1f1f1] [&::-webkit-scrollbar-track]:rounded-[10px] dark:[&::-webkit-scrollbar-track]:bg-gray-800
        [&::-webkit-scrollbar-thumb]:bg-[#38003c] [&::-webkit-scrollbar-thumb]:rounded-[10px] dark:[&::-webkit-scrollbar-thumb]:bg-gray-400
        max-h-[70vh] lg:max-h-none lg:min-h-0 lg:flex-1"
      >
        {isLoading ? (
          <p className="text-center text-gray-500 dark:text-gray-200 py-6">
            Loading Matches…
          </p>
        ) : past.count + upcoming.count + live.count === 0 ? (
          <p className="text-center text-gray-500 dark:text-gray-200 py-6">
            {emptyMessage}
          </p>
        ) : (
          <>
            {/* Favorite teams' matches, which also appear under their league */}
            <MatchGroup
              name="Favorites"
              title={<FavoritesTitle />}
              finished={leagueGroups
                .flatMap((group) => group.finished)
                .filter(hasFavoriteTeam)}
              inPlay={leagueGroups
                .flatMap((group) => group.inPlay)
                .filter(hasFavoriteTeam)}
              scheduled={leagueGroups
                .flatMap((group) => group.scheduled)
                .filter(hasFavoriteTeam)}
              h2hMap={h2hMap}
              h2hLoading={isH2HFetching}
              isOpen={!collapsed.includes("Favorites")}
              onToggle={() => toggleGroup("Favorites")}
            />

            {leagueGroups.map((group) => (
              <MatchGroup
                key={group.league}
                name={group.league}
                title={<LeagueTitle league={group.league} />}
                finished={group.finished}
                inPlay={group.inPlay}
                scheduled={group.scheduled}
                h2hMap={h2hMap}
                h2hLoading={isH2HFetching}
                isOpen={!collapsed.includes(group.league)}
                onToggle={() => toggleGroup(group.league)}
              />
            ))}
          </>
        )}
      </div>
    </section>
  );
}
