import { Request, Response } from "express";
import type {
  ApiError,
  Matchweek,
  MyPick,
  PickemHistory,
  PickemRecord,
  Profile,
  UserPick,
} from "@epl/shared";
import { Authenticated } from "../../middleware/auth";
import { Validated } from "../../middleware/validation";
import { getMatchPicksService, getMatchweekService } from "./matchweek.service";
import {
  getMyPicksService,
  removePickService,
  savePickService,
  type PickResult,
} from "./picks.service";
import { getUsernameService, saveUsernameService } from "./profile.service";
import {
  getPickemHistoryService,
  getPickemRecordService,
} from "./record.service";
import {
  getMatchPicksSchemas,
  getMatchweekSchemas,
  getMyPicksSchemas,
  getPickemHistorySchemas,
  removePickSchemas,
  savePickSchemas,
  saveProfileSchemas,
} from "./pickem.schemas";

const LOCKED = "This match has kicked off, so picks are locked";
const NOT_FOUND = "No upcoming match with this ID";

// What to answer when a pick isn't saved
const PICK_ERRORS: Record<
  Exclude<PickResult, "saved">,
  { status: number; error: string }
> = {
  not_found: { status: 404, error: NOT_FOUND },
  locked: { status: 409, error: LOCKED },
  not_open: { status: 409, error: "Picks aren't open for this match yet" },
  no_username: { status: 409, error: "Choose a username first" },
};

export const getProfile = async (
  _req: Request,
  res: Response<Profile, Authenticated>,
): Promise<void> => {
  res.json({ username: await getUsernameService(res.locals.user.id) });
};

export const saveProfile = async (
  _req: Request,
  res: Response<
    Profile | ApiError,
    Authenticated & Validated<typeof saveProfileSchemas>
  >,
): Promise<void> => {
  const { username } = res.locals.validated.body;
  const saved = await saveUsernameService(res.locals.user.id, username);
  if (!saved) {
    res.status(409).json({ error: "That username is taken" });
    return;
  }
  res.json({ username });
};

export const savePick = async (
  _req: Request,
  res: Response<ApiError, Authenticated & Validated<typeof savePickSchemas>>,
): Promise<void> => {
  const { fixtureId } = res.locals.validated.params;
  const { pick } = res.locals.validated.body;
  const result = await savePickService(res.locals.user.id, fixtureId, pick);
  if (result !== "saved") {
    const { status, error } = PICK_ERRORS[result];
    res.status(status).json({ error });
    return;
  }
  res.status(204).end();
};

export const removePick = async (
  _req: Request,
  res: Response<ApiError, Authenticated & Validated<typeof removePickSchemas>>,
): Promise<void> => {
  const { fixtureId } = res.locals.validated.params;
  const result = await removePickService(res.locals.user.id, fixtureId);
  if (result === "not_found") {
    res.status(404).json({ error: NOT_FOUND });
    return;
  }
  if (result === "locked") {
    res.status(409).json({ error: LOCKED });
    return;
  }
  res.status(204).end();
};

export const getMyPicks = async (
  _req: Request,
  res: Response<MyPick[], Authenticated & Validated<typeof getMyPicksSchemas>>,
): Promise<void> => {
  const { league, matchday } = res.locals.validated.query;
  res.json(await getMyPicksService(res.locals.user.id, league, matchday));
};

export const getPickemRecord = async (
  _req: Request,
  res: Response<PickemRecord[], Authenticated>,
): Promise<void> => {
  res.json(await getPickemRecordService(res.locals.user.id));
};

export const getPickemHistory = async (
  _req: Request,
  res: Response<
    PickemHistory,
    Authenticated & Validated<typeof getPickemHistorySchemas>
  >,
): Promise<void> => {
  const { query } = res.locals.validated;
  res.json(await getPickemHistoryService(res.locals.user.id, query));
};

export const getMatchweek = async (
  _req: Request,
  res: Response<Matchweek, Validated<typeof getMatchweekSchemas>>,
): Promise<void> => {
  const { league, matchday } = res.locals.validated.query;
  res.json(await getMatchweekService(league, matchday));
};

export const getMatchPicks = async (
  _req: Request,
  res: Response<UserPick[], Validated<typeof getMatchPicksSchemas>>,
): Promise<void> => {
  const { league, homeTeam, awayTeam } = res.locals.validated.query;
  res.json(await getMatchPicksService(league, homeTeam, awayTeam));
};
