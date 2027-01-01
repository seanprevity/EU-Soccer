import express from "express";
import { validate } from "../../middleware/validation";
import { getMatchPicks, getMatchweek } from "./pickem.controller";
import { getMatchPicksSchemas, getMatchweekSchemas } from "./pickem.schemas";

// Public: anyone can see the matches, the percentages and who picked what
const router = express.Router();

router.get("/matchweek", validate(getMatchweekSchemas), getMatchweek);
router.get("/match-picks", validate(getMatchPicksSchemas), getMatchPicks);

export default router;
