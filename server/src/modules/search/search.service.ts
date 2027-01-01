import { asc, gt, sql, type Column } from "drizzle-orm";
import type { SearchResults } from "@epl/shared";
import { leagues, teams } from "../../../drizzle/schema";
import { db } from "../../lib/db";
import { withDbSpan, withSpan } from "../../lib/span";
import { normalizeSearch, TEAM_ALIASES } from "./search.aliases";

// Few enough that the leagues below them stay in view
const MAX_TEAMS = 6;

type TeamMatch = { name: string; position: number };

// Where the lowercase text first appears in the name: 1 is the start, 0 is not at all
const matchPosition = (name: Column, text: string) =>
  sql<number>`strpos(lower(${name}), ${text})`;

// Teams with another name that contains the text ("manchester" -> Man City, Man United)
const findAliasMatches = (text: string): TeamMatch[] => {
  const aliasText = text.replace(/-/g, " ");
  const matches: TeamMatch[] = [];
  for (const [name, aliases] of Object.entries(TEAM_ALIASES)) {
    for (const alias of aliases) {
      const position = alias.toLowerCase().indexOf(aliasText) + 1;
      if (position > 0) matches.push({ name, position });
    }
  }
  return matches;
};

// Best matches first, each team once. On a tie, a match on the real name beats another name.
const rankTeams = (dbMatches: TeamMatch[], aliasMatches: TeamMatch[]) => {
  const sorted = [...dbMatches, ...aliasMatches].sort(
    (a, b) => a.position - b.position,
  );
  const names = new Set(sorted.map((match) => match.name));
  return [...names].slice(0, MAX_TEAMS);
};

// Teams and leagues whose name contains the text. The earlier the match, the higher it ranks.
export const getSearchResultsService = async (
  q: string,
): Promise<SearchResults> => {
  const text = normalizeSearch(q);
  return await withSpan(
    "search.getSearchResults",
    { "search.text": text },
    async (span) => {
      const teamPosition = matchPosition(teams.teamName, text);
      const leaguePosition = matchPosition(leagues.name, text);

      const [teamRows, leagueRows] = await Promise.all([
        withDbSpan("teams", async (dbSpan) => {
          const rows = await db
            .select({ name: teams.teamName, position: teamPosition })
            .from(teams)
            .where(gt(teamPosition, 0))
            .orderBy(asc(teamPosition), asc(teams.teamName))
            .limit(MAX_TEAMS);
          dbSpan.setAttribute("db.response.returned_rows", rows.length);
          return rows;
        }),
        withDbSpan("leagues", async (dbSpan) => {
          const rows = await db
            .select({ name: leagues.name })
            .from(leagues)
            .where(gt(leaguePosition, 0))
            .orderBy(asc(leaguePosition), asc(leagues.name));
          dbSpan.setAttribute("db.response.returned_rows", rows.length);
          return rows;
        }),
      ]);

      const teamNames = rankTeams(teamRows, findAliasMatches(text));
      span.setAttribute("search.teams", teamNames.length);
      span.setAttribute("search.leagues", leagueRows.length);

      return {
        teams: teamNames,
        leagues: leagueRows.map((row) => row.name),
      };
    },
  );
};
