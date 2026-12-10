import { Request, Response } from "express";
import {
  getLast5TeamStatsService,
  getLeagueTeamStatsService,
  getSeasonTeamStatsService,
} from "./teamstats.service";
import { Validated } from "../../middleware/validation";
import {
  getLeagueTeamStatsSchemas,
  getTeamStatsSchemas,
} from "./teamstats.schemas";
import { TeamStats, TeamStatsPair } from "@epl/shared";

export const getSeasonTeamStats = async (
  _req: Request,
  res: Response<TeamStatsPair, Validated<typeof getTeamStatsSchemas>>,
): Promise<void> => {
  const { team1, team2 } = res.locals.validated.query;
  res.json(await getSeasonTeamStatsService(team1, team2));
};

export const getLast5TeamStats = async (
  _req: Request,
  res: Response<TeamStatsPair, Validated<typeof getTeamStatsSchemas>>,
): Promise<void> => {
  const { team1, team2 } = res.locals.validated.query;
  res.json(await getLast5TeamStatsService(team1, team2));
};

export const getLeagueTeamStats = async (
  _req: Request,
  res: Response<TeamStats[], Validated<typeof getLeagueTeamStatsSchemas>>,
): Promise<void> => {
  const { league, season } = res.locals.validated.query;
  res.json(await getLeagueTeamStatsService(league, season));
};
