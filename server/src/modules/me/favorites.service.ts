import { and, asc, eq } from "drizzle-orm";
import type { Favorites } from "@epl/shared";
import {
  leagues,
  teams,
  userFavoriteLeagues,
  userFavoriteTeams,
} from "../../../drizzle/schema";
import { db } from "../../lib/db";
import { withDbSpan, withSpan } from "../../lib/span";

// The server bypasses RLS, so every query here must filter by userId itself.

// A user's favorites, in the order they were added
export const getFavoritesService = async (
  userId: string,
): Promise<Favorites> => {
  return await withSpan("favorites.getFavorites", {}, async (span) => {
    const [teamRows, leagueRows] = await Promise.all([
      withDbSpan("user_favorite_teams", async (dbSpan) => {
        const rows = await db
          .select({ team: userFavoriteTeams.team })
          .from(userFavoriteTeams)
          .where(eq(userFavoriteTeams.userId, userId))
          .orderBy(asc(userFavoriteTeams.createdAt));
        dbSpan.setAttribute("db.response.returned_rows", rows.length);
        return rows;
      }),
      withDbSpan("user_favorite_leagues", async (dbSpan) => {
        const rows = await db
          .select({ league: userFavoriteLeagues.league })
          .from(userFavoriteLeagues)
          .where(eq(userFavoriteLeagues.userId, userId))
          .orderBy(asc(userFavoriteLeagues.createdAt));
        dbSpan.setAttribute("db.response.returned_rows", rows.length);
        return rows;
      }),
    ]);

    span.setAttribute("favorites.teams", teamRows.length);
    span.setAttribute("favorites.leagues", leagueRows.length);

    return {
      teams: teamRows.map((row) => row.team),
      leagues: leagueRows.map((row) => row.league),
    };
  });
};

// Returns false if there is no such team. Adding the same team twice is fine.
export const addFavoriteTeamService = async (
  userId: string,
  team: string,
): Promise<boolean> => {
  return await withSpan(
    "favorites.addTeam",
    { "favorites.team": team },
    async (span) => {
      const found = await withDbSpan("teams", () =>
        db
          .select({ name: teams.teamName })
          .from(teams)
          .where(eq(teams.teamName, team))
          .limit(1),
      );
      span.setAttribute("favorites.team_found", found.length > 0);
      if (found.length === 0) return false;

      await withDbSpan(
        "user_favorite_teams",
        () =>
          db
            .insert(userFavoriteTeams)
            .values({ userId, team })
            .onConflictDoNothing(),
        "INSERT",
      );
      return true;
    },
  );
};

export const removeFavoriteTeamService = async (
  userId: string,
  team: string,
): Promise<void> => {
  await withSpan(
    "favorites.removeTeam",
    { "favorites.team": team },
    async () => {
      await withDbSpan(
        "user_favorite_teams",
        () =>
          db
            .delete(userFavoriteTeams)
            .where(
              and(
                eq(userFavoriteTeams.userId, userId),
                eq(userFavoriteTeams.team, team),
              ),
            ),
        "DELETE",
      );
    },
  );
};

// Returns false if there is no such league. Adding the same league twice is fine.
export const addFavoriteLeagueService = async (
  userId: string,
  league: string,
): Promise<boolean> => {
  return await withSpan(
    "favorites.addLeague",
    { "favorites.league": league },
    async (span) => {
      const found = await withDbSpan("leagues", () =>
        db
          .select({ name: leagues.name })
          .from(leagues)
          .where(eq(leagues.name, league))
          .limit(1),
      );
      span.setAttribute("favorites.league_found", found.length > 0);
      if (found.length === 0) return false;

      await withDbSpan(
        "user_favorite_leagues",
        () =>
          db
            .insert(userFavoriteLeagues)
            .values({ userId, league })
            .onConflictDoNothing(),
        "INSERT",
      );
      return true;
    },
  );
};

export const removeFavoriteLeagueService = async (
  userId: string,
  league: string,
): Promise<void> => {
  await withSpan(
    "favorites.removeLeague",
    { "favorites.league": league },
    async () => {
      await withDbSpan(
        "user_favorite_leagues",
        () =>
          db
            .delete(userFavoriteLeagues)
            .where(
              and(
                eq(userFavoriteLeagues.userId, userId),
                eq(userFavoriteLeagues.league, league),
              ),
            ),
        "DELETE",
      );
    },
  );
};
