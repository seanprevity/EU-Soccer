import express from "express";
import { getSearchResults } from "./search.controller";
import { getSearchResultsSchemas } from "./search.schemas";
import { validate } from "../../middleware/validation";

const router = express.Router();

router.get("/", validate(getSearchResultsSchemas), getSearchResults);

export default router;
