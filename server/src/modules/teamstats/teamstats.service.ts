import { matchStats, standings } from "../../../drizzle/schema";
import { and, eq, gte, inArray, lt } from "drizzle-orm";
import { db } from "../../lib/db";
import { curSeason } from "../../config/map";
import {
  getLast5MatchStatsService,
  getTeamMatchStatsService,
} from "../matches/matches.service";
import { MatchStats, Standing, TeamStatsPair } from "@epl/shared";
import { withDbSpan, withSpan } from "../../lib/span";

function sumMatchStats(team: string, matches: MatchStats[]) {
  const totals = {
    shots: 0,
    shotsOnTarget: 0,
    oppShots: 0,
    oppShotsOnTarget: 0,
    corners: 0,
    yellows: 0,
    reds: 0,
    xg: 0,
    xga: 0,
    cleanSheets: 0,
    failedToScore: 0,
    possession: 0,
  };

  for (const match of matches) {
    const isHome = match.homeTeam === team;

    totals.shots += (isHome ? match.hs : match.as) ?? 0;
    totals.shotsOnTarget += (isHome ? match.hst : match.ast) ?? 0;
    totals.oppShots += (isHome ? match.as : match.hs) ?? 0;
    totals.oppShotsOnTarget += (isHome ? match.ast : match.hst) ?? 0;
    totals.corners += (isHome ? match.hc : match.ac) ?? 0;
    totals.yellows += (isHome ? match.hy : match.ay) ?? 0;
    totals.reds += (isHome ? match.hr : match.ar) ?? 0;
    totals.xg += (isHome ? match.hxg : match.axg) ?? 0;
    totals.xga += (isHome ? match.axg : match.hxg) ?? 0;
    totals.possession += (isHome ? match.hposs : match.aposs) ?? 0;

    const scored = isHome ? match.fthg : match.ftag;
    const conceded = isHome ? match.ftag : match.fthg;
    if (conceded === 0) totals.cleanSheets++;
    if (scored === 0) totals.failedToScore++;
  }

  return totals;
}

const calculateStats = (
  team: string,
  matches: MatchStats[],
  standing?: Standing,
) => ({
  name: standing?.name ?? team,
  won: standing?.won ?? 0,
  draw: standing?.draw ?? 0,
  lost: standing?.lost ?? 0,
  gf: standing?.goalsFor ?? 0,
  ga: standing?.goalsAgainst ?? 0,
  gd: standing?.goalDifference ?? 0,
  form: standing?.form ?? "",
  played: standing?.played ?? matches.length,
  ...sumMatchStats(team, matches),
});

const calculateLast5Stats = (team: string, matches: MatchStats[]) => {
  let won = 0;
  let draw = 0;
  let lost = 0;
  let gf = 0;
  let ga = 0;
  const form: string[] = [];

  for (const match of matches) {
    const isHome = match.homeTeam === team;
    const scored = (isHome ? match.fthg : match.ftag) ?? 0;
    const conceded = (isHome ? match.ftag : match.fthg) ?? 0;
    gf += scored;
    ga += conceded;

    if (scored > conceded) {
      won++;
      form.push("W");
    } else if (scored === conceded) {
      draw++;
      form.push("D");
    } else {
      lost++;
      form.push("L");
    }
  }

  return {
    name: team,
    won,
    draw,
    lost,
    gf,
    ga,
    gd: gf - ga,
    played: matches.length,
    form: form.reverse().join(""),
    ...sumMatchStats(team, matches),
  };
};

export const getSeasonTeamStatsService = async (
  team1: string,
  team2: string,
): Promise<TeamStatsPair> => {
  return await withSpan(
    "teamstats.getSeasonTeamStats",
    {
      "teamstats.team_1": team1,
      "teamstats.team_2": team2,
      "teamstats.season": curSeason,
    },
    async (span) => {
      const [teamStandings, team1Matches, team2Matches] = await Promise.all([
        withDbSpan("standings", async (dbSpan) => {
          const result = await db
            .select()
            .from(standings)
            .where(
              and(
                eq(standings.season, curSeason),
                eq(standings.type, "TOTAL"),
                inArray(standings.name, [team1, team2]),
              ),
            );
          dbSpan.setAttribute("db.response.returned_rows", result.length);
          return result;
        }),
        getTeamMatchStatsService(team1),
        getTeamMatchStatsService(team2),
      ]);

      span.setAttribute("teamstats.team_1_matches", team1Matches.length);
      span.setAttribute("teamstats.team_2_matches", team2Matches.length);
      span.setAttribute("teamstats.standings_found", teamStandings.length);

      return [
        calculateStats(
          team1,
          team1Matches,
          teamStandings.find((s) => s.name === team1),
        ),
        calculateStats(
          team2,
          team2Matches,
          teamStandings.find((s) => s.name === team2),
        ),
      ];
    },
  );
};

export const getLast5TeamStatsService = async (
  team1: string,
  team2: string,
): Promise<TeamStatsPair> => {
  return await withSpan(
    "teamstats.getLast5TeamStats",
    {
      "teamstats.team_1": team1,
      "teamstats.team_2": team2,
    },
    async (span) => {
      const [last5Team1, last5Team2] = await Promise.all([
        getLast5MatchStatsService(team1),
        getLast5MatchStatsService(team2),
      ]);

      span.setAttribute("teamstats.team_1_matches", last5Team1.length);
      span.setAttribute("teamstats.team_2_matches", last5Team2.length);

      return [
        calculateLast5Stats(team1, last5Team1),
        calculateLast5Stats(team2, last5Team2),
      ];
    },
  );
};

function seasonBoundary(startYear: number): string {
  if (startYear === 2020) {
    return "2020-08-10";
  }
  return `${startYear}-07-15`;
}

function seasonWindow(season: string) {
  const startYear = Number(season);
  return {
    from: seasonBoundary(startYear),
    to: seasonBoundary(startYear + 1),
  };
}

function groupMatchesByTeam(matches: MatchStats[]) {
  const byTeam = new Map<string, MatchStats[]>();

  for (const match of matches) {
    const teams = [match.homeTeam, match.awayTeam];
    for (const team of teams) {
      if (!team) continue;
      const list = byTeam.get(team) ?? [];
      list.push(match);
      byTeam.set(team, list);
    }
  }

  return byTeam;
}

export const getLeagueTeamStatsService = async (
  league: string,
  season: string,
) => {
  return await withSpan(
    "teamstats.getLeagueTeamStats",
    {
      "teamstats.league": league,
      "teamstats.season": season,
    },
    async (span) => {
      const { from, to } = seasonWindow(season);

      const [tableRows, seasonMatches] = await Promise.all([
        withDbSpan("standings", async (dbSpan) => {
          const result = await db
            .select()
            .from(standings)
            .where(
              and(
                eq(standings.league, league),
                eq(standings.season, season),
                eq(standings.type, "TOTAL"),
              ),
            )
            .orderBy(standings.position);
          dbSpan.setAttribute("db.response.returned_rows", result.length);
          return result;
        }),
        withDbSpan("matchStats", async (dbSpan) => {
          const result = await db
            .select()
            .from(matchStats)
            .where(
              and(
                eq(matchStats.league, league),
                gte(matchStats.matchDate, from),
                lt(matchStats.matchDate, to),
              ),
            );
          dbSpan.setAttribute("db.response.returned_rows", result.length);
          return result;
        }),
      ]);

      const matchesByTeam = groupMatchesByTeam(seasonMatches);

      const teamStats = [];
      for (const standing of tableRows) {
        const teamMatches = matchesByTeam.get(standing.name) ?? [];
        teamStats.push(calculateStats(standing.name, teamMatches, standing));
      }

      span.setAttribute("teamstats.teams", teamStats.length);
      span.setAttribute("teamstats.matches", seasonMatches.length);

      return teamStats;
    },
  );
};
