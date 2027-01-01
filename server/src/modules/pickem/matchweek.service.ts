import { and, asc, count, eq, inArray } from "drizzle-orm";
import type { Matchweek, PickemMatch, UserPick } from "@epl/shared";
import { curSeason } from "../../config/map";
import {
  matchStats,
  picks,
  profiles,
  upcomingMatches,
} from "../../../drizzle/schema";
import { db } from "../../lib/db";
import { withDbSpan, withSpan } from "../../lib/span";
import { playedInSeason } from "./scoring.service";

const MAX_USER_PICKS = 100;

type Fixture = {
  id: number;
  matchday: number | null;
  homeTeam: string;
  awayTeam: string;
  matchDate: string;
};

/**
 * The matchweek a league is on now: normally the one with the most upcoming matches.
 * If the week before still has matches to play first, it's that one instead.
 * This ignores old postponed games, which are usually alone in their matchweek.
 */
export function findCurrentMatchday(fixtures: Fixture[]): number | null {
  const counts = new Map<number, number>();
  const firstKickoff = new Map<number, string>();

  for (const { matchday, matchDate } of fixtures) {
    if (matchday === null) continue;
    counts.set(matchday, (counts.get(matchday) ?? 0) + 1);

    const first = firstKickoff.get(matchday);
    if (!first || matchDate < first) firstKickoff.set(matchday, matchDate);
  }

  let busiest: number | null = null;
  for (const [matchday, matches] of counts) {
    const most = busiest === null ? 0 : counts.get(busiest)!;
    const isTieButEarlier = matches === most && matchday < busiest!;
    if (matches > most || isTieButEarlier) busiest = matchday;
  }
  if (busiest === null) return null;

  const previousFirst = firstKickoff.get(busiest - 1);
  if (previousFirst && previousFirst < firstKickoff.get(busiest)!) {
    return busiest - 1;
  }
  return busiest;
}

// Fills in the final scores of the matches that have finished
async function addFinalScores(
  league: string,
  matches: Map<string, PickemMatch>,
): Promise<void> {
  if (matches.size === 0) return;
  const homeTeams = [...matches.values()].map((match) => match.homeTeam);

  const results = await withDbSpan("matchStats", async (dbSpan) => {
    const rows = await db
      .select({
        homeTeam: matchStats.homeTeam,
        awayTeam: matchStats.awayTeam,
        homeScore: matchStats.fthg,
        awayScore: matchStats.ftag,
      })
      .from(matchStats)
      .where(
        and(
          eq(matchStats.league, league),
          inArray(matchStats.homeTeam, homeTeams),
          playedInSeason(curSeason),
        ),
      );
    dbSpan.setAttribute("db.response.returned_rows", rows.length);
    return rows;
  });

  for (const { homeTeam, awayTeam, homeScore, awayScore } of results) {
    // The query also returns these teams' other home games
    const match = matches.get(`${homeTeam}|${awayTeam}`);
    if (!match || homeScore === null || awayScore === null) continue;
    match.homeScore = homeScore;
    match.awayScore = awayScore;
  }
}

// One matchweek of a league, with how many people picked each result
export const getMatchweekService = async (
  league: string,
  requestedMatchday?: number,
): Promise<Matchweek> => {
  return await withSpan(
    "pickem.getMatchweek",
    { "pickem.league": league, "pickem.season": curSeason },
    async (span) => {
      const [fixtures, pickedMatchdays] = await Promise.all([
        withDbSpan("upcomingMatches", () =>
          db
            .select({
              id: upcomingMatches.id,
              matchday: upcomingMatches.matchday,
              homeTeam: upcomingMatches.homeTeam,
              awayTeam: upcomingMatches.awayTeam,
              matchDate: upcomingMatches.matchDate,
            })
            .from(upcomingMatches)
            .where(
              and(
                eq(upcomingMatches.league, league),
                eq(upcomingMatches.season, curSeason),
              ),
            ),
        ),
        withDbSpan("picks", () =>
          db
            .selectDistinct({ matchday: picks.matchday })
            .from(picks)
            .where(and(eq(picks.league, league), eq(picks.season, curSeason))),
        ),
      ]);

      const available = new Set<number>();
      for (const { matchday } of pickedMatchdays) available.add(matchday);
      for (const { matchday } of fixtures) {
        if (matchday !== null) available.add(matchday);
      }
      const matchdays = [...available].sort((a, b) => a - b);

      // Between seasons or in a long break, fall back to the latest one played
      const latest = matchdays[matchdays.length - 1] ?? null;
      const matchday =
        requestedMatchday ?? findCurrentMatchday(fixtures) ?? latest;
      if (matchday === null) {
        return { league, season: curSeason, matchday, matchdays, matches: [] };
      }
      span.setAttribute("pickem.matchday", matchday);

      const pickCounts = await withDbSpan("picks", () =>
        db
          .select({
            homeTeam: picks.homeTeam,
            awayTeam: picks.awayTeam,
            kickoff: picks.kickoff,
            pick: picks.pick,
            total: count(),
          })
          .from(picks)
          .where(
            and(
              eq(picks.league, league),
              eq(picks.season, curSeason),
              eq(picks.matchday, matchday),
            ),
          )
          .groupBy(picks.homeTeam, picks.awayTeam, picks.kickoff, picks.pick),
      );

      const now = new Date().toISOString();
      const matches = new Map<string, PickemMatch>();

      for (const fixture of fixtures) {
        if (fixture.matchday !== matchday) continue;
        matches.set(`${fixture.homeTeam}|${fixture.awayTeam}`, {
          fixtureId: fixture.id,
          homeTeam: fixture.homeTeam,
          awayTeam: fixture.awayTeam,
          kickoff: fixture.matchDate,
          isLocked: fixture.matchDate <= now,
          homeScore: null,
          awayScore: null,
          counts: { home: 0, draw: 0, away: 0 },
        });
      }

      for (const row of pickCounts) {
        const key = `${row.homeTeam}|${row.awayTeam}`;
        let match = matches.get(key);
        // Played matches are gone from upcomingMatches, so rebuild them from the picks
        if (!match) {
          match = {
            fixtureId: null,
            homeTeam: row.homeTeam,
            awayTeam: row.awayTeam,
            kickoff: row.kickoff.toISOString(),
            isLocked: true,
            homeScore: null,
            awayScore: null,
            counts: { home: 0, draw: 0, away: 0 },
          };
          matches.set(key, match);
        }
        match.counts[row.pick] += row.total;
      }

      await addFinalScores(league, matches);

      const sorted = [...matches.values()].sort((a, b) => {
        const byKickoff = a.kickoff.localeCompare(b.kickoff);
        if (byKickoff !== 0) return byKickoff;
        return a.homeTeam.localeCompare(b.homeTeam);
      });
      span.setAttribute("pickem.matches", sorted.length);

      return {
        league,
        season: curSeason,
        matchday,
        matchdays,
        matches: sorted,
      };
    },
  );
};

// Who picked what for one match. Usernames only, never account IDs.
export const getMatchPicksService = async (
  league: string,
  homeTeam: string,
  awayTeam: string,
): Promise<UserPick[]> => {
  return await withSpan(
    "pickem.getMatchPicks",
    { "pickem.league": league },
    async () => {
      return await withDbSpan("picks", async (dbSpan) => {
        const rows = await db
          .select({ username: profiles.username, pick: picks.pick })
          .from(picks)
          .innerJoin(profiles, eq(profiles.userId, picks.userId))
          .where(
            and(
              eq(picks.league, league),
              eq(picks.season, curSeason),
              eq(picks.homeTeam, homeTeam),
              eq(picks.awayTeam, awayTeam),
            ),
          )
          .orderBy(asc(profiles.username))
          .limit(MAX_USER_PICKS);
        dbSpan.setAttribute("db.response.returned_rows", rows.length);
        return rows;
      });
    },
  );
};
