import { and, eq } from "drizzle-orm";
import type { MyPick, PickChoice } from "@epl/shared";
import { curSeason } from "../../config/map";
import { picks, upcomingMatches } from "../../../drizzle/schema";
import { db } from "../../lib/db";
import { withDbSpan, withSpan } from "../../lib/span";
import { getUsernameService } from "./profile.service";

// The server bypasses RLS, so every query here must filter by userId itself.

export type PickResult =
  | "saved"
  | "not_found"
  | "locked"
  | "not_open"
  | "no_username";

async function findFixture(fixtureId: number) {
  const rows = await withDbSpan("upcomingMatches", () =>
    db
      .select({
        league: upcomingMatches.league,
        season: upcomingMatches.season,
        matchday: upcomingMatches.matchday,
        homeTeam: upcomingMatches.homeTeam,
        awayTeam: upcomingMatches.awayTeam,
        matchDate: upcomingMatches.matchDate,
      })
      .from(upcomingMatches)
      .where(eq(upcomingMatches.id, fixtureId))
      .limit(1),
  );
  return rows[0];
}

// Saves a pick, or changes it if the match hasn't kicked off
export const savePickService = async (
  userId: string,
  fixtureId: number,
  pick: PickChoice,
): Promise<PickResult> => {
  return await withSpan(
    "pickem.savePick",
    { "pickem.fixture_id": fixtureId },
    async (span) => {
      const fixture = await findFixture(fixtureId);
      if (!fixture) return "not_found";

      const kickoff = new Date(fixture.matchDate);
      if (kickoff <= new Date()) return "locked";
      if (fixture.matchday === null) return "not_open";

      const username = await getUsernameService(userId);
      if (!username) return "no_username";

      const { league, season, matchday, homeTeam, awayTeam } = fixture;
      span.setAttributes({
        "pickem.league": league,
        "pickem.matchday": matchday,
      });

      await withDbSpan(
        "picks",
        () =>
          db
            .insert(picks)
            .values({
              userId,
              league,
              season,
              matchday,
              homeTeam,
              awayTeam,
              pick,
              kickoff,
            })
            .onConflictDoUpdate({
              target: [
                picks.userId,
                picks.league,
                picks.season,
                picks.homeTeam,
                picks.awayTeam,
              ],
              // matchday and kickoff too, in case the match was moved since
              set: { pick, matchday, kickoff, updatedAt: new Date() },
            }),
        "INSERT",
      );
      return "saved";
    },
  );
};

// Takes back a pick before kick-off. Fine if there wasn't one.
export const removePickService = async (
  userId: string,
  fixtureId: number,
): Promise<"removed" | "not_found" | "locked"> => {
  return await withSpan(
    "pickem.removePick",
    { "pickem.fixture_id": fixtureId },
    async () => {
      const fixture = await findFixture(fixtureId);
      if (!fixture) return "not_found";
      if (new Date(fixture.matchDate) <= new Date()) return "locked";

      await withDbSpan(
        "picks",
        () =>
          db
            .delete(picks)
            .where(
              and(
                eq(picks.userId, userId),
                eq(picks.league, fixture.league),
                eq(picks.season, fixture.season),
                eq(picks.homeTeam, fixture.homeTeam),
                eq(picks.awayTeam, fixture.awayTeam),
              ),
            ),
        "DELETE",
      );
      return "removed";
    },
  );
};

export const getMyPicksService = async (
  userId: string,
  league: string,
  matchday: number,
): Promise<MyPick[]> => {
  return await withSpan(
    "pickem.getMyPicks",
    { "pickem.league": league, "pickem.matchday": matchday },
    async () => {
      return await withDbSpan("picks", async (dbSpan) => {
        const rows = await db
          .select({
            homeTeam: picks.homeTeam,
            awayTeam: picks.awayTeam,
            pick: picks.pick,
            isCorrect: picks.isCorrect,
          })
          .from(picks)
          .where(
            and(
              eq(picks.userId, userId),
              eq(picks.league, league),
              eq(picks.season, curSeason),
              eq(picks.matchday, matchday),
            ),
          );
        dbSpan.setAttribute("db.response.returned_rows", rows.length);
        return rows;
      });
    },
  );
};
