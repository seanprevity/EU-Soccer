import { Request, Response } from "express";
import type { ApiError, Favorites } from "@epl/shared";
import { Authenticated } from "../../middleware/auth";
import { Validated } from "../../middleware/validation";
import {
  addFavoriteLeagueService,
  addFavoriteTeamService,
  getFavoritesService,
  removeFavoriteLeagueService,
  removeFavoriteTeamService,
} from "./favorites.service";
import { favoriteLeagueSchemas, favoriteTeamSchemas } from "./me.schemas";

type TeamLocals = Authenticated & Validated<typeof favoriteTeamSchemas>;
type LeagueLocals = Authenticated & Validated<typeof favoriteLeagueSchemas>;

export const getFavorites = async (
  _req: Request,
  res: Response<Favorites, Authenticated>,
): Promise<void> => {
  res.json(await getFavoritesService(res.locals.user.id));
};

export const addFavoriteTeam = async (
  _req: Request,
  res: Response<ApiError, TeamLocals>,
): Promise<void> => {
  const { team } = res.locals.validated.params;
  const added = await addFavoriteTeamService(res.locals.user.id, team);
  if (!added) {
    res.status(404).json({ error: "No team with this name" });
    return;
  }
  res.status(204).end();
};

export const removeFavoriteTeam = async (
  _req: Request,
  res: Response<ApiError, TeamLocals>,
): Promise<void> => {
  const { team } = res.locals.validated.params;
  await removeFavoriteTeamService(res.locals.user.id, team);
  res.status(204).end();
};

export const addFavoriteLeague = async (
  _req: Request,
  res: Response<ApiError, LeagueLocals>,
): Promise<void> => {
  const { league } = res.locals.validated.params;
  const added = await addFavoriteLeagueService(res.locals.user.id, league);
  if (!added) {
    res.status(404).json({ error: "No league with this name" });
    return;
  }
  res.status(204).end();
};

export const removeFavoriteLeague = async (
  _req: Request,
  res: Response<ApiError, LeagueLocals>,
): Promise<void> => {
  const { league } = res.locals.validated.params;
  await removeFavoriteLeagueService(res.locals.user.id, league);
  res.status(204).end();
};
