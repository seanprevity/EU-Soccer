import {
  favoriteLeagueQuerySchema,
  favoriteTeamQuerySchema,
} from "@epl/shared";
import { RequestSchemas } from "../../middleware/validation";

export const favoriteTeamSchemas = {
  params: favoriteTeamQuerySchema,
} satisfies RequestSchemas;

export const favoriteLeagueSchemas = {
  params: favoriteLeagueQuerySchema,
} satisfies RequestSchemas;
