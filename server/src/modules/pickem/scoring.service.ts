import { and, eq, gte, isNotNull, lt, sql } from "drizzle-orm";
import { curSeason } from "../../config/map";
import { matchStats, picks } from "../../../drizzle/schema";
import { db } from "../../lib/db";
import { withDbSpan, withSpan } from "../../lib/span";

/**
 * Limits matchStats to one season. It has no season column, and the same fixture is
 * played every year. Seasons run August to July, the same rule that sets the season on fixtures.
 */
export function playedInSeason(season: string) {
  const seasonStart = new Date(Date.UTC(Number(season), 7, 1)); // aug 1
  const nextSeasonStart = new Date(Date.UTC(Number(season) + 1, 7, 1));
  return and(
    gte(matchStats.matchDate, seasonStart.toISOString()),
    lt(matchStats.matchDate, nextSeasonStart.toISOString()),
  );
}

// Marks this season's picks right or wrong, and returns how many changed.
// Safe to run repeatedly: it only touches picks that are unscored or whose result was corrected.
export const scorePicksService = async (): Promise<number> => {
  return await withSpan(
    "pickem.scorePicks",
    { "pickem.season": curSeason },
    async (span) => {
      const result = sql`case
        when ${matchStats.fthg} > ${matchStats.ftag} then 'home'
        when ${matchStats.fthg} < ${matchStats.ftag} then 'away'
        else 'draw'
      end`;
      const isCorrect = sql<boolean>`(${picks.pick} = ${result})`;

      const updated = await withDbSpan(
        "picks",
        () =>
          db
            .update(picks)
            .set({ isCorrect })
            .from(matchStats)
            .where(
              and(
                eq(picks.season, curSeason),
                eq(matchStats.league, picks.league),
                eq(matchStats.homeTeam, picks.homeTeam),
                eq(matchStats.awayTeam, picks.awayTeam),
                playedInSeason(curSeason),
                // Without both scores, the case above would call it a draw
                isNotNull(matchStats.fthg),
                isNotNull(matchStats.ftag),
                // "is distinct from" also matches null, so unscored picks are included
                sql`${picks.isCorrect} is distinct from ${isCorrect}`,
              ),
            ),
        "UPDATE",
      );

      span.setAttribute("pickem.picks_updated", updated.count);
      console.log(`[pickem] scored ${updated.count} picks`);
      return updated.count;
    },
  );
};
