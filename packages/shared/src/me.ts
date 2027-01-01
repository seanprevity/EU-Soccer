import z from "zod";

export const favoritesSchema = z.object({
  teams: z.array(z.string()),
  leagues: z.array(z.string()),
});
export type Favorites = z.infer<typeof favoritesSchema>;

export const favoriteTeamQuerySchema = z.object({
  team: z.string().trim().min(1),
});
export const favoriteLeagueQuerySchema = z.object({
  league: z.string().trim().min(1),
});

export const usernameSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_]{3,20}$/, {
    error: "Use 3 to 20 letters, numbers or underscores",
  });
export const profileBodySchema = z.object({ username: usernameSchema });

// username is null until someone chooses one
export const profileSchema = z.object({ username: z.string().nullable() });
export type Profile = z.infer<typeof profileSchema>;

export const pickChoiceSchema = z.enum(["home", "draw", "away"]);
export type PickChoice = z.infer<typeof pickChoiceSchema>;

export const fixtureIdParamsSchema = z.object({
  fixtureId: z.coerce.number().int().positive(),
});
export const pickBodySchema = z.object({ pick: pickChoiceSchema });

export const matchweekQuerySchema = z.object({
  league: z.string().trim().min(1),
  // Left out: the league's current matchweek
  matchday: z.coerce.number().int().positive().optional(),
});
export const myPicksQuerySchema = z.object({
  league: z.string().trim().min(1),
  matchday: z.coerce.number().int().positive(),
});
export const matchPicksQuerySchema = z.object({
  league: z.string().trim().min(1),
  homeTeam: z.string().trim().min(1),
  awayTeam: z.string().trim().min(1),
});

// How many people picked each result
export const pickCountsSchema = z.object({
  home: z.number(),
  draw: z.number(),
  away: z.number(),
});

export const pickemMatchSchema = z.object({
  fixtureId: z.number().nullable(), // null once the fixture has been played
  homeTeam: z.string(),
  awayTeam: z.string(),
  kickoff: z.string(),
  isLocked: z.boolean(),
  homeScore: z.number().nullable(), // null until the match has finished
  awayScore: z.number().nullable(),
  counts: pickCountsSchema,
});
export type PickemMatch = z.infer<typeof pickemMatchSchema>;

export const matchweekSchema = z.object({
  league: z.string(),
  season: z.string(),
  matchday: z.number().nullable(), // null when there is nothing to show
  matchdays: z.array(z.number()),
  matches: z.array(pickemMatchSchema),
});
export type Matchweek = z.infer<typeof matchweekSchema>;

export const myPickSchema = z.object({
  homeTeam: z.string(),
  awayTeam: z.string(),
  pick: pickChoiceSchema,
  isCorrect: z.boolean().nullable(), // null until the match is scored
});
export type MyPick = z.infer<typeof myPickSchema>;

export const userPickSchema = z.object({
  username: z.string(),
  pick: pickChoiceSchema,
});
export type UserPick = z.infer<typeof userPickSchema>;

// One season and league of my pick 'em record
export const pickemRecordSchema = z.object({
  season: z.string(),
  league: z.string(),
  correct: z.number(),
  scored: z.number(), // right or wrong, so correct ones are included
  waiting: z.number(), // not played or not scored yet
});
export type PickemRecord = z.infer<typeof pickemRecordSchema>;

export const pickemHistoryQuerySchema = z.object({
  // Left out: every season
  season: z
    .string()
    .regex(/^\d{4}$/, { error: "Use a year, like 2026" })
    .optional(),
  // Left out: every league
  league: z.string().trim().min(1).optional(),
  offset: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const pickemHistoryPickSchema = z.object({
  season: z.string(),
  league: z.string(),
  matchday: z.number(),
  homeTeam: z.string(),
  awayTeam: z.string(),
  kickoff: z.string(),
  pick: pickChoiceSchema,
  isCorrect: z.boolean().nullable(), // null until the match is scored
  homeScore: z.number().nullable(), // null until the match has finished
  awayScore: z.number().nullable(),
  counts: pickCountsSchema, // everyone's picks, not only mine
});
export type PickemHistoryPick = z.infer<typeof pickemHistoryPickSchema>;

export const pickemHistorySchema = z.object({
  picks: z.array(pickemHistoryPickSchema),
  hasMore: z.boolean(),
});
export type PickemHistory = z.infer<typeof pickemHistorySchema>;
