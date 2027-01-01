import {
  pgTable,
  foreignKey,
  unique,
  pgPolicy,
  text,
  numeric,
  timestamp,
  bigint,
  serial,
  integer,
  primaryKey,
  doublePrecision,
  jsonb,
  index,
  date,
  uniqueIndex,
  uuid,
  pgSchema,
  check,
  boolean,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type {
  HalfStats,
  MatchEvent,
  MatchLineups,
  MatchResult,
} from "@epl/shared";

// Every table: anyone can read, only the service role can write.
// (The server connects as the database owner, which bypasses RLS entirely;
//  these only govern access through Supabase's API keys.)
const isServiceRole = sql`(auth.role() = 'service_role'::text)`;

function publicReadPolicy() {
  return pgPolicy("Allow public read", {
    as: "permissive",
    for: "select",
    to: ["public"],
    using: sql`true`,
  });
}

function serviceRoleWritePolicy() {
  return pgPolicy("Service role full write", {
    as: "permissive",
    for: "all",
    to: ["public"],
    using: isServiceRole,
    withCheck: isServiceRole,
  });
}

export const odds = pgTable(
  "odds",
  {
    bookmaker: text().notNull(),
    marketType: text("market_type").default("h2h").notNull(),
    oddsHome: numeric("odds_home"),
    oddsDraw: numeric("odds_draw"),
    oddsAway: numeric("odds_away"),
    updatedAt: timestamp("updated_at", { mode: "string" }).defaultNow(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    match: bigint({ mode: "number" }),
  },
  (table) => [
    foreignKey({
      columns: [table.match],
      foreignColumns: [upcomingMatches.id],
      name: "odds_match_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    unique("odds_bookmaker_match_unique").on(table.bookmaker, table.match),
    publicReadPolicy(),
    serviceRoleWritePolicy(),
  ],
);

export const teams = pgTable(
  "teams",
  {
    id: serial().primaryKey().notNull(),
    teamName: text("team_name").notNull(),
  },
  (table) => [
    unique("teams_team_name_key1").on(table.teamName),
    publicReadPolicy(),
    serviceRoleWritePolicy(),
  ],
);

export const leagues = pgTable(
  "leagues",
  {
    name: text().primaryKey().notNull(),
    country: text(),
  },
  (table) => [
    unique("leagues_name_key").on(table.name),
    publicReadPolicy(),
    serviceRoleWritePolicy(),
  ],
);

export const players = pgTable(
  "players",
  {
    name: text().primaryKey().notNull(),
    imageUrl: text("image_url"),
    imageCheckedAt: timestamp("image_checked_at", {
      withTimezone: true,
      mode: "string",
    }),
  },
  (table) => [publicReadPolicy(), serviceRoleWritePolicy()],
);

export const upcomingMatches = pgTable(
  "upcomingMatches",
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: "number" }).primaryKey().generatedByDefaultAsIdentity({
      name: "upcoming_matches_id_seq",
      startWith: 1,
      increment: 1,
      minValue: 1,
      maxValue: 9223372036854775807,
      cache: 1,
    }),
    matchDate: text("MatchDate").notNull(),
    homeTeam: text("HomeTeam").notNull(),
    awayTeam: text("AwayTeam").notNull(),
    league: text("League").notNull(),
    lineups: jsonb("lineups").$type<MatchLineups>(),
    season: text("season").notNull(),
    matchday: integer("matchday"),
  },
  (table) => [
    foreignKey({
      columns: [table.awayTeam],
      foreignColumns: [teams.teamName],
      name: "upcoming_matches_AwayTeam_fkey",
    }).onUpdate("cascade"),
    foreignKey({
      columns: [table.homeTeam],
      foreignColumns: [teams.teamName],
      name: "upcoming_matches_HomeTeam_fkey",
    }).onUpdate("cascade"),
    foreignKey({
      columns: [table.league],
      foreignColumns: [leagues.name],
      name: "upcoming_matches_League_fkey",
    }).onUpdate("cascade"),
    unique("upcomingMatches_league_season_teams_key").on(
      table.league,
      table.season,
      table.homeTeam,
      table.awayTeam,
    ),
    publicReadPolicy(),
    serviceRoleWritePolicy(),
  ],
);

export const matchStats = pgTable(
  "matchStats",
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: "number" }).primaryKey().generatedByDefaultAsIdentity({
      name: "match_stats_id_seq",
      startWith: 1,
      increment: 1,
      minValue: 1,
      maxValue: 9223372036854775807,
      cache: 1,
    }),
    homeTeam: text("HomeTeam").notNull(),
    awayTeam: text("AwayTeam").notNull(),
    matchDate: text("MatchDate"),
    ftr: text("FTR").$type<MatchResult>(),
    hs: integer("HS"),
    as: integer("AS"),
    hst: integer("HST"),
    ast: integer("AST"),
    hc: integer("HC"),
    ac: integer("AC"),
    fthg: integer("FTHG"),
    ftag: integer("FTAG"),
    hy: integer("HY"),
    ay: integer("AY"),
    hr: integer("HR"),
    ar: integer("AR"),
    hf: integer("HF"),
    af: integer("AF"),
    league: text("League").notNull(),
    hxg: doublePrecision("HxG"),
    axg: doublePrecision("AxG"),
    espnId: text("EspnId"),
    events: jsonb("Events").$type<MatchEvent[]>(),
    hposs: doublePrecision("HPoss"),
    aposs: doublePrecision("APoss"),
    hbs: integer("HBS"),
    abs: integer("ABS"),
    hsv: integer("HSV"),
    asv: integer("ASV"),
    lineups: jsonb("Lineups").$type<MatchLineups>(),
    firstHalf: jsonb("FirstHalf").$type<HalfStats>(),
  },
  (table) => [
    foreignKey({
      columns: [table.awayTeam],
      foreignColumns: [teams.teamName],
      name: "match_stats_AwayTeam_fkey",
    }).onUpdate("cascade"),
    foreignKey({
      columns: [table.homeTeam],
      foreignColumns: [teams.teamName],
      name: "match_stats_HomeTeam_fkey",
    }).onUpdate("cascade"),
    foreignKey({
      columns: [table.league],
      foreignColumns: [leagues.name],
      name: "match_stats_League_fkey",
    }).onUpdate("cascade"),
    publicReadPolicy(),
    serviceRoleWritePolicy(),
    uniqueIndex("match_stats_espn_id_unique").on(table.espnId),
    index("matchStats_HomeTeam_MatchDate_idx").on(
      table.homeTeam,
      table.matchDate,
    ),
    index("matchStats_AwayTeam_MatchDate_idx").on(
      table.awayTeam,
      table.matchDate,
    ),
    index("matchStats_League_MatchDate_idx").on(table.league, table.matchDate),
    index("matchStats_MatchDate_idx").on(table.matchDate),
  ],
);

export const standings = pgTable(
  "standings",
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: "number" }).primaryKey().generatedByDefaultAsIdentity({
      name: "standings_id_seq",
      startWith: 1,
      increment: 1,
      minValue: 1,
      maxValue: 9223372036854775807,
      cache: 1,
    }),
    league: text().notNull(),
    name: text().notNull(),
    season: text().notNull(),
    position: integer().notNull(),
    played: integer().notNull(),
    won: integer().notNull(),
    draw: integer().notNull(),
    lost: integer().notNull(),
    goalsAgainst: integer().notNull(),
    goalsFor: integer().notNull(),
    goalDifference: integer().notNull(),
    points: integer().notNull(),
    form: text(),
    recentGf: integer(),
    recentGa: integer(),
    type: text().notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.league],
      foreignColumns: [leagues.name],
      name: "standings_league_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    foreignKey({
      columns: [table.name],
      foreignColumns: [teams.teamName],
      name: "standings_name_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    unique("standings_league_name_season_type_unique").on(
      table.league,
      table.name,
      table.season,
      table.type,
    ),
    publicReadPolicy(),
    serviceRoleWritePolicy(),
  ],
);

export const topPlayers = pgTable(
  "topPlayers",
  {
    player: text().notNull(),
    value: integer().notNull(),
    category: text().notNull(),
    appearances: integer(),
    season: text().notNull(),
    team: text().notNull(),
    league: text(),
    imageUrl: text(),
  },
  (table) => [
    foreignKey({
      columns: [table.league],
      foreignColumns: [leagues.name],
      name: "goalScorers_league_fkey",
    }).onUpdate("cascade"),
    foreignKey({
      columns: [table.player],
      foreignColumns: [players.name],
      name: "goalScorers_player_fkey",
    }).onUpdate("cascade"),
    foreignKey({
      columns: [table.team],
      foreignColumns: [teams.teamName],
      name: "goalScorers_team_fkey",
    }).onUpdate("cascade"),
    unique("top_players_unique").on(
      table.league,
      table.season,
      table.category,
      table.player,
    ),
    publicReadPolicy(),
    serviceRoleWritePolicy(),
  ],
);

export const squad = pgTable(
  "squad",
  {
    id: bigint({ mode: "number" }).primaryKey().generatedByDefaultAsIdentity({
      name: "squad_id_seq",
      startWith: 1,
      increment: 1,
      minValue: 1,
      maxValue: 9223372036854775807,
      cache: 1,
    }),
    player: text().notNull(),
    position: text(),
    number: integer(),
    team: text(),
    league: text(),
    espnId: text("espn_id"),
    // Bio
    nationality: text(),
    nationalityCode: text("nationality_code"),
    flagUrl: text("flag_url"),
    dateOfBirth: date("date_of_birth"),
    heightIn: integer("height_in"),
    weightLbs: integer("weight_lbs"),
    // League stats for statsSeason (null when ESPN sent no stats for the player)
    statsSeason: text("stats_season"),
    appearances: integer(),
    subIns: integer("sub_ins"),
    goals: integer(),
    assists: integer(),
    ownGoals: integer("own_goals"),
    shots: integer(),
    shotsOnTarget: integer("shots_on_target"),
    yellowCards: integer("yellow_cards"),
    redCards: integer("red_cards"),
    foulsCommitted: integer("fouls_committed"),
    foulsSuffered: integer("fouls_suffered"),
    offsides: integer(),
    saves: integer(),
    goalsConceded: integer("goals_conceded"),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }),
  },
  (table) => [
    foreignKey({
      columns: [table.player],
      foreignColumns: [players.name],
      name: "squad_player_fkey",
    }).onUpdate("cascade"),
    foreignKey({
      columns: [table.team],
      foreignColumns: [teams.teamName],
      name: "squad_team_fkey",
    }).onUpdate("cascade"),
    unique("squad_team_player_unique").on(table.player, table.team),
    index("squad_espn_id_idx").on(table.espnId),
    publicReadPolicy(),
    serviceRoleWritePolicy(),
  ],
);

export const head2Head = pgTable(
  "head2head",
  {
    team1: text().notNull(),
    team2: text().notNull(),
    mp: integer("MP").default(0),
    team1Wins: integer("team1_wins").default(0),
    team2Wins: integer("team2_wins").default(0),
    draws: integer().default(0),
    last5: integer()
      .array()
      .default(sql`Array[]::Integer[]`)
      .notNull(), // [RAY]
  },
  (table) => [
    foreignKey({
      columns: [table.team1],
      foreignColumns: [teams.teamName],
      name: "head2head_team1_fkey",
    }),
    foreignKey({
      columns: [table.team2],
      foreignColumns: [teams.teamName],
      name: "head2head_team2_fkey",
    }),
    primaryKey({
      columns: [table.team1, table.team2],
      name: "head_to_head_pkey",
    }),
    unique("unique_teams").on(table.team1, table.team2),
    publicReadPolicy(),
    serviceRoleWritePolicy(),
  ],
);

export const liveMatches = pgTable(
  "liveMatches",
  {
    id: bigint({ mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
    espnId: text().notNull(),
    league: text().notNull(),
    homeTeam: text().notNull(),
    awayTeam: text().notNull(),
    kickoff: text().notNull(),
    status: text(),
    period: text(),
    clock: text(),
    homeScore: integer().notNull(),
    awayScore: integer().notNull(),
    events: jsonb().$type<MatchEvent[]>(),
    lineups: jsonb().$type<MatchLineups>(),
    updatedAt: text(),
    hs: integer("HS"),
    as: integer("AS"),
    hst: integer("HST"),
    ast: integer("AST"),
    hc: integer("HC"),
    ac: integer("AC"),
    hy: integer("HY"),
    ay: integer("AY"),
    hr: integer("HR"),
    ar: integer("AR"),
    hf: integer("HF"),
    af: integer("AF"),
    hxg: doublePrecision("HxG"),
    axg: doublePrecision("AxG"),
    hposs: doublePrecision("HPoss"),
    aposs: doublePrecision("APoss"),
    hbs: integer("HBS"),
    abs: integer("ABS"),
    hsv: integer("HSV"),
    asv: integer("ASV"),
    firstHalf: jsonb("firstHalf").$type<HalfStats>(),
  },
  (table) => [
    foreignKey({
      columns: [table.awayTeam],
      foreignColumns: [teams.teamName],
      name: "liveMatches_awayTeam_fkey",
    }).onUpdate("cascade"),
    foreignKey({
      columns: [table.homeTeam],
      foreignColumns: [teams.teamName],
      name: "liveMatches_homeTeam_fkey",
    }).onUpdate("cascade"),
    foreignKey({
      columns: [table.league],
      foreignColumns: [leagues.name],
      name: "liveMatches_league_fkey",
    }).onUpdate("cascade"),
    unique("liveMatches_espnId_key").on(table.espnId),
  ],
).enableRLS();

// Supabase's own accounts table, only here so our tables can reference it.
// Not exported, so drizzle-kit doesn't try to manage it.
const authUsers = pgSchema("auth").table("users", {
  id: uuid("id").primaryKey(),
});

export const userFavoriteTeams = pgTable(
  "user_favorite_teams",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    team: text("team").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.team] }),
    foreignKey({
      columns: [table.team],
      foreignColumns: [teams.teamName],
      name: "user_favorite_teams_team_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
  ],
).enableRLS();

export const userFavoriteLeagues = pgTable(
  "user_favorite_leagues",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    league: text("league").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.league] }),
    foreignKey({
      columns: [table.league],
      foreignColumns: [leagues.name],
      name: "user_favorite_leagues_league_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
  ],
).enableRLS();

export const profiles = pgTable(
  "profiles",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    username: text("username").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "profiles_username_check",
      sql`${table.username} ~ '^[A-Za-z0-9_]{3,20}$'`,
    ),
    // "Sean" and "sean" count as the same name
    uniqueIndex("profiles_username_lower_key").on(
      sql`lower(${table.username})`,
    ),
  ],
).enableRLS();

export const picks = pgTable(
  "picks",
  {
    // Points at profiles, so you need a username before you can pick
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.userId, { onDelete: "cascade" }),
    league: text("league").notNull(),
    season: text("season").notNull(),
    matchday: integer("matchday").notNull(),
    homeTeam: text("home_team").notNull(),
    awayTeam: text("away_team").notNull(),
    pick: text("pick").$type<"home" | "draw" | "away">().notNull(),
    kickoff: timestamp("kickoff", { withTimezone: true }).notNull(),
    isCorrect: boolean("is_correct"), // null until the match is scored
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({
      columns: [
        table.userId,
        table.league,
        table.season,
        table.homeTeam,
        table.awayTeam,
      ],
    }),
    foreignKey({
      columns: [table.league],
      foreignColumns: [leagues.name],
      name: "picks_league_fkey",
    }).onUpdate("cascade"),
    foreignKey({
      columns: [table.homeTeam],
      foreignColumns: [teams.teamName],
      name: "picks_home_team_fkey",
    }).onUpdate("cascade"),
    foreignKey({
      columns: [table.awayTeam],
      foreignColumns: [teams.teamName],
      name: "picks_away_team_fkey",
    }).onUpdate("cascade"),
    check("picks_pick_check", sql`${table.pick} in ('home', 'draw', 'away')`),
    index("picks_fixture_idx").on(
      table.league,
      table.season,
      table.homeTeam,
      table.awayTeam,
    ),
    check("picks_matchday_check", sql`${table.matchday} > 0`),
    index("picks_matchday_idx").on(table.league, table.season, table.matchday),
  ],
).enableRLS();
