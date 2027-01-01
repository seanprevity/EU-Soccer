import { and, asc, count, desc, eq, inArray, or, sql, type SQL } from "drizzle-orm";
import type {
  PickemHistory,
  PickemHistoryPick,
  PickemRecord,
} from "@epl/shared";
import { matchStats, picks } from "../../../drizzle/schema";
import { db } from "../../lib/db";
import { withDbSpan, withSpan } from "../../lib/span";
import { playedInSeason } from "./scoring.service";

// The server bypasses RLS, so queries on picks here must filter by userId themselves.
// Only addPickCounts doesn't: it returns totals, never who picked what.

type HistoryOptions = {
  season?: string;
  league?: string;
  offset: number;
  limit: number;
};

// How many of a user's picks were right, for each season and league they've picked in
export const getPickemRecordService = async (
  userId: string,
): Promise<PickemRecord[]> => {
  return await withSpan("pickem.getRecord", {}, async () => {
    return await withDbSpan("picks", async (dbSpan) => {
      const rows = await db
        .select({
          season: picks.season,
          league: picks.league,
          correct:
            sql`count(*) filter (where ${picks.isCorrect} = true)`.mapWith(
              Number,
            ),
          // Counting a column skips its nulls, which leaves the scored picks
          scored: count(picks.isCorrect),
          waiting:
            sql`count(*) filter (where ${picks.isCorrect} is null)`.mapWith(
              Number,
            ),
        })
        .from(picks)
        .where(eq(picks.userId, userId))
        .groupBy(picks.season, picks.league)
        .orderBy(desc(picks.season), asc(picks.league));
      dbSpan.setAttribute("db.response.returned_rows", rows.length);
      return rows;
    });
  });
};

// Fills in the final scores of the matches that have finished.
// Not a join: a second matchStats row for a match would then repeat the pick and upset the paging.
async function addFinalScores(history: PickemHistoryPick[]): Promise<void> {
  if (history.length === 0) return;

  const picksByMatch = new Map<string, PickemHistoryPick>();
  const seasons = new Set<string>();
  const leagues = new Set<string>();
  const homeTeams = new Set<string>();
  for (const pick of history) {
    const { season, league, homeTeam, awayTeam } = pick;
    picksByMatch.set(`${season}|${league}|${homeTeam}|${awayTeam}`, pick);
    seasons.add(season);
    leagues.add(league);
    homeTeams.add(homeTeam);
  }

  // matchStats has no season column, so work it out with the same rule that scoring uses
  const inEachSeason: (SQL | undefined)[] = [];
  const seasonCases: SQL[] = [];
  for (const season of seasons) {
    inEachSeason.push(playedInSeason(season));
    seasonCases.push(sql`when ${playedInSeason(season)} then ${season}`);
  }
  const matchSeason = sql<string>`case ${sql.join(seasonCases, sql` `)} end`;

  const results = await withDbSpan("matchStats", async (dbSpan) => {
    const rows = await db
      .select({
        season: matchSeason,
        league: matchStats.league,
        homeTeam: matchStats.homeTeam,
        awayTeam: matchStats.awayTeam,
        homeScore: matchStats.fthg,
        awayScore: matchStats.ftag,
      })
      .from(matchStats)
      .where(
        and(
          inArray(matchStats.league, [...leagues]),
          inArray(matchStats.homeTeam, [...homeTeams]),
          or(...inEachSeason),
        ),
      );
    dbSpan.setAttribute("db.response.returned_rows", rows.length);
    return rows;
  });

  for (const row of results) {
    const { season, league, homeTeam, awayTeam, homeScore, awayScore } = row;
    // The query also returns these teams' other home games
    const pick = picksByMatch.get(
      `${season}|${league}|${homeTeam}|${awayTeam}`,
    );
    if (!pick || homeScore === null || awayScore === null) continue;
    pick.homeScore = homeScore;
    pick.awayScore = awayScore;
  }
}

// Fills in how many people picked each result
async function addPickCounts(history: PickemHistoryPick[]): Promise<void> {
  if (history.length === 0) return;

  const picksByMatch = new Map<string, PickemHistoryPick>();
  const isOneOfThese: (SQL | undefined)[] = [];
  for (const pick of history) {
    const { season, league, homeTeam, awayTeam } = pick;
    picksByMatch.set(`${season}|${league}|${homeTeam}|${awayTeam}`, pick);
    isOneOfThese.push(
      and(
        eq(picks.league, league),
        eq(picks.season, season),
        eq(picks.homeTeam, homeTeam),
        eq(picks.awayTeam, awayTeam),
      ),
    );
  }

  const totals = await withDbSpan("picks", async (dbSpan) => {
    const rows = await db
      .select({
        season: picks.season,
        league: picks.league,
        homeTeam: picks.homeTeam,
        awayTeam: picks.awayTeam,
        pick: picks.pick,
        total: count(),
      })
      .from(picks)
      .where(or(...isOneOfThese))
      .groupBy(
        picks.season,
        picks.league,
        picks.homeTeam,
        picks.awayTeam,
        picks.pick,
      );
    dbSpan.setAttribute("db.response.returned_rows", rows.length);
    return rows;
  });

  for (const { season, league, homeTeam, awayTeam, pick, total } of totals) {
    const match = picksByMatch.get(
      `${season}|${league}|${homeTeam}|${awayTeam}`,
    );
    if (match) match.counts[pick] = total;
  }
}

// One page of a user's picks, newest kick-off first
export const getPickemHistoryService = async (
  userId: string,
  { season, league, offset, limit }: HistoryOptions,
): Promise<PickemHistory> => {
  return await withSpan(
    "pickem.getHistory",
    {
      "pickem.season": season ?? "all",
      "pickem.league": league ?? "all",
      "pickem.offset": offset,
      "pickem.limit": limit,
    },
    async (span) => {
      const conditions = [eq(picks.userId, userId)];
      if (season !== undefined) conditions.push(eq(picks.season, season));
      if (league !== undefined) conditions.push(eq(picks.league, league));

      const rows = await withDbSpan("picks", async (dbSpan) => {
        const result = await db
          .select({
            season: picks.season,
            league: picks.league,
            matchday: picks.matchday,
            homeTeam: picks.homeTeam,
            awayTeam: picks.awayTeam,
            kickoff: picks.kickoff,
            pick: picks.pick,
            isCorrect: picks.isCorrect,
          })
          .from(picks)
          .where(and(...conditions))
          // Many matches share a kick-off, so the teams settle the order between them
          .orderBy(
            desc(picks.kickoff),
            asc(picks.homeTeam),
            asc(picks.awayTeam),
          )
          // One extra row tells us whether there are more
          .limit(limit + 1)
          .offset(offset);
        dbSpan.setAttribute("db.response.returned_rows", result.length);
        return result;
      });

      const history: PickemHistoryPick[] = [];
      for (const row of rows.slice(0, limit)) {
        history.push({
          ...row,
          kickoff: row.kickoff.toISOString(),
          homeScore: null,
          awayScore: null,
          counts: { home: 0, draw: 0, away: 0 },
        });
      }
      await Promise.all([addFinalScores(history), addPickCounts(history)]);

      const hasMore = rows.length > limit;
      span.setAttributes({
        "pickem.picks": history.length,
        "pickem.has_more": hasMore,
      });
      return { picks: history, hasMore };
    },
  );
};
