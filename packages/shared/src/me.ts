import z from "zod";

export const favoritesSchema = z.object({
  teams: z.array(z.string()),
  leagues: z.array(z.string()),
});

export const favoriteTeamQuerySchema = z.object({
  team: z.string().trim().min(1),
});
export const favoriteLeagueQuerySchema = z.object({
  league: z.string().trim().min(1),
});

export type Favorites = z.infer<typeof favoritesSchema>;
