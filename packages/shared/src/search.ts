import { z } from "zod";

export const SEARCH_MAX_LENGTH = 50;

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(SEARCH_MAX_LENGTH),
});

// Names only, best match first
export const searchResultsSchema = z.object({
  teams: z.array(z.string()),
  leagues: z.array(z.string()),
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;
export type SearchResults = z.infer<typeof searchResultsSchema>;
