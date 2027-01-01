import { searchQuerySchema } from "@epl/shared";
import { RequestSchemas } from "../../middleware/validation";

export const getSearchResultsSchemas = {
  query: searchQuerySchema,
} satisfies RequestSchemas;
