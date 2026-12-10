import { teamStatsQuerySchema, leagueTeamStatsQuerySchema } from "@epl/shared";
import { RequestSchemas } from "../../middleware/validation";

export const getTeamStatsSchemas = {
  query: teamStatsQuerySchema,
} satisfies RequestSchemas;

export const getLeagueTeamStatsSchemas = {
  query: leagueTeamStatsQuerySchema,
} satisfies RequestSchemas;
