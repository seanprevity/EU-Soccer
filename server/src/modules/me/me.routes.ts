import express, { type Request, type Response } from "express";
import { requireAuth, type Authenticated } from "../../middleware/auth";
import { validate } from "../../middleware/validation";
import {
  addFavoriteLeague,
  addFavoriteTeam,
  getFavorites,
  removeFavoriteLeague,
  removeFavoriteTeam,
} from "./favorites.controller";
import { favoriteLeagueSchemas, favoriteTeamSchemas } from "./me.schemas";
import {
  getMyPicks,
  getPickemHistory,
  getPickemRecord,
  getProfile,
  removePick,
  savePick,
  saveProfile,
} from "../pickem/pickem.controller";
import {
  getMyPicksSchemas,
  getPickemHistorySchemas,
  removePickSchemas,
  savePickSchemas,
  saveProfileSchemas,
} from "../pickem/pickem.schemas";

const router = express.Router();

// Everything under /me is personal: signed-in users only, and never cached
router.use(requireAuth);
router.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

router.get("/", (_req: Request, res: Response<unknown, Authenticated>) => {
  res.json({ id: res.locals.user.id });
});

router.get("/favorites", getFavorites);

router
  .route("/favorites/teams/:team")
  .all(validate(favoriteTeamSchemas))
  .put(addFavoriteTeam)
  .delete(removeFavoriteTeam);

router
  .route("/favorites/leagues/:league")
  .all(validate(favoriteLeagueSchemas))
  .put(addFavoriteLeague)
  .delete(removeFavoriteLeague);

router.get("/profile", getProfile);
router.put("/profile", validate(saveProfileSchemas), saveProfile);

router.get("/picks", validate(getMyPicksSchemas), getMyPicks);
router.put("/picks/:fixtureId", validate(savePickSchemas), savePick);
router.delete("/picks/:fixtureId", validate(removePickSchemas), removePick);

router.get("/pickem-record", getPickemRecord);
router.get(
  "/pickem-history",
  validate(getPickemHistorySchemas),
  getPickemHistory,
);

export default router;
