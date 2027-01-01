import {
  fixtureIdParamsSchema,
  matchPicksQuerySchema,
  matchweekQuerySchema,
  myPicksQuerySchema,
  pickBodySchema,
  pickemHistoryQuerySchema,
  profileBodySchema,
} from "@epl/shared";
import { RequestSchemas } from "../../middleware/validation";

export const saveProfileSchemas = {
  body: profileBodySchema,
} satisfies RequestSchemas;

export const savePickSchemas = {
  params: fixtureIdParamsSchema,
  body: pickBodySchema,
} satisfies RequestSchemas;

export const removePickSchemas = {
  params: fixtureIdParamsSchema,
} satisfies RequestSchemas;

export const getMyPicksSchemas = {
  query: myPicksQuerySchema,
} satisfies RequestSchemas;

export const getPickemHistorySchemas = {
  query: pickemHistoryQuerySchema,
} satisfies RequestSchemas;

export const getMatchweekSchemas = {
  query: matchweekQuerySchema,
} satisfies RequestSchemas;

export const getMatchPicksSchemas = {
  query: matchPicksQuerySchema,
} satisfies RequestSchemas;
