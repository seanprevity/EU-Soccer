import { Request, Response } from "express";
import { ApiError, SearchResults } from "@epl/shared";
import { Validated } from "../../middleware/validation";
import { getSearchResultsSchemas } from "./search.schemas";
import { getSearchResultsService } from "./search.service";

export const getSearchResults = async (
  _req: Request,
  res: Response<
    SearchResults | ApiError,
    Validated<typeof getSearchResultsSchemas>
  >,
): Promise<void> => {
  const { q } = res.locals.validated.query;
  res.json(await getSearchResultsService(q));
};
