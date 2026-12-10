import express from "express";
import {
  getLast5TeamStats,
  getLeagueTeamStats,
  getSeasonTeamStats,
} from "./teamstats.controller";
import { validate } from "../../middleware/validation";
import {
  getLeagueTeamStatsSchemas,
  getTeamStatsSchemas,
} from "./teamstats.schemas";

const router = express.Router();

router.get("/season", validate(getTeamStatsSchemas), getSeasonTeamStats);
router.get("/last5", validate(getTeamStatsSchemas), getLast5TeamStats);
router.get("/league", validate(getLeagueTeamStatsSchemas), getLeagueTeamStats);

export default router;
