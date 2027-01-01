import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import {
  h2hMatchesResponseSchema,
  type H2HMatchesResponse,
  type ExpectedStanding,
  H2H,
  Standing,
  expectedStandingSchema,
  standingSchema,
  Team,
  teamSchema,
  League,
  leagueSchema,
  TeamStatsPair,
  teamStatsPairSchema,
  TopPlayerEntry,
  TopPlayerCategory,
  SquadPlayerWithImage,
  squadPlayerWithImageSchema,
  topPlayerEntrySchema,
  matchStatsSchema,
  MatchStats,
  UpcomingMatch,
  upcomingMatchSchema,
  matchPreviewSchema,
  MatchPreview,
  Odds,
  oddsSchema,
  PaginatedMatches,
  paginatedMatchesSchema,
  SimulationResult,
  simulationResultSchema,
  HomeAwayMatches,
  homeAwayMatchesSchema,
  LiveMatch,
  liveMatchSchema,
  LiveMatchResponse,
  liveMatchResponseSchema,
  UpcomingLineups,
  upcomingLineupsSchema,
  MatchFilters,
  MatchFilterOptions,
  matchFilterOptionsSchema,
  TeamStats,
  teamStatsSchema,
  Favorites,
  favoritesSchema,
  SearchResults,
  searchResultsSchema,
} from "@epl/shared";
import { withToast } from "@/lib/utils";
import { z } from "zod";

export type SessionUser = { id: string; name: string; email: string };

const fetchFromApi = fetchBaseQuery({
  baseUrl: process.env.NEXT_PUBLIC_BASE_API_URL,
});

// The login token lasts an hour. If it runs out while a tab is open, a /me request gets a 401:
// /auth/session renews the cookie, then we try once more.
const baseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const result = await fetchFromApi(args, api, extraOptions);

  const url = typeof args === "string" ? args : args.url;
  const isExpiredLogin = url.startsWith("/me") && result.error?.status === 401;
  if (!isExpiredLogin) return result;

  try {
    await fetch("/auth/session");
  } catch {
    return result; // offline: keep the original error
  }
  return await fetchFromApi(args, api, extraOptions);
};

export const api = createApi({
  baseQuery,
  reducerPath: "api",
  tagTypes: [
    "Standings",
    "matchStats",
    "upcomingMatches",
    "topPlayers",
    "head2Head",
    "odds",
    "teamStats",
    "teams",
    "squad",
    "simulation",
  ],
  endpoints: (build) => ({
    // gets standings for a specific league + season
    getStandings: build.query<Standing[], { league: string; season: string }>({
      query: ({ league, season }) => ({
        url: `/standings`,
        method: "GET",
        params: {
          league,
          season: season.split("/")[0],
        },
      }),
      transformResponse: (raw: unknown) => z.array(standingSchema).parse(raw),
      providesTags: ["Standings"],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to get standings.",
        });
      },
    }),

    getRecentTeamStandings: build.query<Standing, { team: string }>({
      query: ({ team }) => ({
        url: `/standings/recent`,
        method: "GET",
        params: { team },
      }),
      transformResponse: (raw: unknown) => standingSchema.parse(raw),
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to get standings.",
        });
      },
    }),

    getRecentTableStandings: build.query<Standing[], { team: string }>({
      query: ({ team }) => ({
        url: `/standings/table`,
        method: "GET",
        params: { team },
      }),
      transformResponse: (raw: unknown) => z.array(standingSchema).parse(raw),
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to get standings.",
        });
      },
    }),

    // gets standings for the two teams in a match
    getTeamStandings: build.query<Standing[], { team1: string; team2: string }>(
      {
        query: ({ team1, team2 }) => ({
          url: `/standings/teams`,
          method: "GET",
          params: { team1, team2 },
        }),
        transformResponse: (raw: unknown) => z.array(standingSchema).parse(raw),
        async onQueryStarted(_, { queryFulfilled }) {
          await withToast(queryFulfilled, {
            error: "Failed to fetch team standings.",
          });
        },
      },
    ),

    getTeamsExpectedStandings: build.query<
      ExpectedStanding[],
      { teams: string[] }
    >({
      query: ({ teams }) => ({
        url: "/standings/expected",
        method: "GET",
        params: { teams: teams.join(",") },
      }),
      transformResponse: (raw: unknown) =>
        z.array(expectedStandingSchema).parse(raw),
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to get expected standings.",
        });
      },
    }),

    // returns teamStats on the season for two teams
    getSeasonTeamStats: build.query<
      TeamStatsPair,
      { team1: string; team2: string }
    >({
      query: ({ team1, team2 }) => ({
        url: `/teamstats/season`,
        method: "GET",
        params: { team1, team2 },
      }),
      transformResponse: (raw: unknown) => teamStatsPairSchema.parse(raw),
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to fetch season team stats.",
        });
      },
    }),

    // returns stats for two teams based on last 5 matches
    getLast5TeamStats: build.query<
      TeamStatsPair,
      { team1: string; team2: string }
    >({
      query: ({ team1, team2 }) => ({
        url: `/teamstats/last5`,
        method: "GET",
        params: { team1, team2 },
      }),
      transformResponse: (raw: unknown) => teamStatsPairSchema.parse(raw),
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to fetch last 5 team stats.",
        });
      },
    }),

    // gets upcoming matches in db for next 10 days
    getUpcomingMatches: build.query<UpcomingMatch[], void>({
      query: () => ({
        url: `/matches/upcoming`,
        method: "GET",
      }),
      transformResponse: (raw: unknown) =>
        z.array(upcomingMatchSchema).parse(raw),
      providesTags: ["upcomingMatches"],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to fetch upcoming matches.",
        });
      },
    }),

    getPastMatches: build.query<MatchPreview[], void>({
      query: () => ({
        url: `/matches/past`,
        method: "GET",
      }),
      transformResponse: (raw: unknown) =>
        z.array(matchPreviewSchema).parse(raw),
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to fetch past matches.",
        });
      },
    }),

    // gets stats for 1 or more matches (used right now for post match page with one id, needs all stats)
    getMatchStats: build.query<MatchStats[], { ids: number[] | number }>({
      query: ({ ids }) => ({
        url: `/matches/stats`,
        method: "GET",
        params: {
          ids: Array.isArray(ids) ? ids.join(",") : ids.toString(),
        },
      }),
      transformResponse: (raw: unknown) => z.array(matchStatsSchema).parse(raw),
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to get match stats.",
        });
      },
    }),

    // gets odds for a specific match
    getOdds: build.query<Odds[], { id: string }>({
      query: ({ id }) => ({
        url: `/matches/odds/${id}`,
        method: "GET",
      }),
      transformResponse: (raw: unknown) => z.array(oddsSchema).parse(raw),
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to get odds.",
        });
      },
    }),

    // pulls h2h data from db
    getHead2Head: build.query<H2H, { team1: string; team2: string }>({
      query: ({ team1, team2 }) => {
        return {
          url: `/h2h/teams`,
          method: "GET",
          params: {
            team1,
            team2,
          },
        };
      },
      providesTags: ["upcomingMatches"],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to get head to head stats.",
        });
      },
    }),

    get5H2HMatches: build.query<
      H2HMatchesResponse,
      { team1: string; team2: string; page: number }
    >({
      query: ({ team1, team2, page = 0 }) => ({
        url: "/h2h/matches",
        method: "GET",
        params: { team1, team2, page },
      }),
      transformResponse: (raw: unknown) => h2hMatchesResponseSchema.parse(raw),
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to get H2H Matches.",
        });
      },
    }),

    // gets h2h data for each upcoming match - pass in upcomingMatch ids.
    getUpcomingHead2Head: build.query<H2H[], { ids: number[] | undefined }>({
      query: ({ ids }) => {
        const idParams = ids?.join(",");
        return {
          url: `/h2h/upcoming?ids=${idParams}`,
          method: "GET",
        };
      },
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to get head to head stats for upcoming matches.",
        });
      },
    }),

    // get's an upcomingMatch by Id
    getUpcomingMatchById: build.query<UpcomingMatch, { id: string }>({
      query: ({ id }) => ({
        url: `/matches/upcoming/${id}`,
        method: "GET",
      }),
      transformResponse: (raw: unknown) => upcomingMatchSchema.parse(raw),
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to get upcoming match by id.",
        });
      },
    }),

    // returns team, basically just the name, used for future fetches
    getTeamByName: build.query<Team, { name: string }>({
      query: ({ name }) => ({
        url: `/teams`,
        method: "GET",
        params: { name },
      }),
      transformResponse: (raw: unknown) => teamSchema.parse(raw),
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to get team by name.",
        });
      },
    }),

    getLeagueByTeam: build.query<League, { name: string }>({
      query: ({ name }) => ({
        url: `/teams/league`,
        method: "GET",
        params: { name },
      }),
      transformResponse: (raw: unknown) => leagueSchema.parse(raw),
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to get league by team.",
        });
      },
    }),

    // gets recent matches for team history page
    getRecentMatches: build.query<
      PaginatedMatches,
      { team: string; offset: number; limit: number } & MatchFilters
    >({
      query: (args) => ({
        url: `/matches/recent`,
        method: "GET",
        params: args,
      }),
      transformResponse: (raw: unknown) => paginatedMatchesSchema.parse(raw),
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to load recent matches.",
        });
      },
    }),

    // everything the match filter controls need
    getMatchFilterOptions: build.query<MatchFilterOptions, { team: string }>({
      query: ({ team }) => ({
        url: `/matches/filters`,
        method: "GET",
        params: { team },
      }),
      transformResponse: (raw: unknown) => matchFilterOptionsSchema.parse(raw),
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to load match filters.",
        });
      },
    }),

    getSquad: build.query<SquadPlayerWithImage[], { team: string }>({
      query: ({ team }) => ({
        url: `/squad`,
        method: "GET",
        params: { team },
      }),
      transformResponse: (raw: unknown) =>
        z.array(squadPlayerWithImageSchema).parse(raw),
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to get squad.",
        });
      },
    }),

    // gets top players for a specific season, league, and category from db
    getTopPlayers: build.query<
      TopPlayerEntry[],
      { league: string; season: string; category: TopPlayerCategory }
    >({
      query: ({ league, season, category }) => ({
        url: `/squad/top-players`,
        method: "GET",
        params: { league, season: season.split("/")[0], category },
      }),
      transformResponse: (raw: unknown) =>
        z.array(topPlayerEntrySchema).parse(raw),
      providesTags: ["Standings"],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to get top players.",
        });
      },
    }),

    getSimulation: build.query<
      SimulationResult,
      { homeTeam: string; awayTeam: string }
    >({
      query: ({ homeTeam, awayTeam }) => ({
        url: `/matches/simulation`,
        method: "GET",
        params: { homeTeam, awayTeam },
      }),
      transformResponse: (raw: unknown) => simulationResultSchema.parse(raw),
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to get simulation.",
        });
      },
    }),

    getHomeAwayMatchStats: build.query<
      HomeAwayMatches,
      { homeTeam: string; awayTeam: string }
    >({
      query: ({ homeTeam, awayTeam }) => ({
        url: "matches/home-away",
        method: "GET",
        params: {
          homeTeam,
          awayTeam,
        },
      }),
      transformResponse: (raw: unknown) => homeAwayMatchesSchema.parse(raw),
    }),

    getLiveMatches: build.query<LiveMatch[], void>({
      query: () => ({
        url: "matches/live",
        method: "GET",
      }),
      transformResponse: (raw: unknown) => z.array(liveMatchSchema).parse(raw),
    }),

    getLiveMatch: build.query<LiveMatchResponse, { espnId: string }>({
      query: ({ espnId }) => ({
        url: `matches/live/${espnId}`,
        method: "GET",
      }),
      transformResponse: (raw: unknown) => liveMatchResponseSchema.parse(raw),
    }),

    getUpcomingLineups: build.query<UpcomingLineups, number>({
      query: (id) => ({
        url: `matches/upcoming/${id}/lineups`,
        method: "GET",
      }),
      transformResponse: (raw: unknown) => upcomingLineupsSchema.parse(raw),
    }),

    getLeagueTeamStats: build.query<
      TeamStats[],
      { league: string; season: string }
    >({
      query: ({ league, season }) => ({
        url: `/teamstats/league`,
        method: "GET",
        params: { league, season: season.split("/")[0] },
      }),
      transformResponse: (raw: unknown) => z.array(teamStatsSchema).parse(raw),
      providesTags: ["teamStats"],
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to get league team stats.",
        });
      },
    }),

    // teams and leagues whose name matches. No toast: the search bar shows its own error.
    getSearchResults: build.query<SearchResults, { q: string }>({
      query: ({ q }) => ({
        url: `/search`,
        method: "GET",
        params: { q },
      }),
      transformResponse: (raw: unknown) => searchResultsSchema.parse(raw),
    }),

    // Who is signed in (null if nobody). Comes from Next.js server.
    getSession: build.query<SessionUser | null, void>({
      async queryFn() {
        try {
          const response = await fetch("/auth/session");
          if (!response.ok) {
            return { error: { status: response.status, data: null } };
          }
          const { user }: { user: SessionUser | null } = await response.json();
          return { data: user };
        } catch (error) {
          return { error: { status: "FETCH_ERROR", error: String(error) } };
        }
      },
    }),

    // the signed-in user's favorite teams and leagues
    getFavorites: build.query<Favorites, void>({
      query: () => ({
        url: `/me/favorites`,
        method: "GET",
        credentials: "include", // sends the login cookie to the API
      }),
      transformResponse: (raw: unknown) => favoritesSchema.parse(raw),
      async onQueryStarted(_, { queryFulfilled }) {
        await withToast(queryFulfilled, {
          error: "Failed to get your favorites.",
        });
      },
    }),

    // adds or removes one favorite
    setFavorite: build.mutation<
      void,
      { kind: "teams" | "leagues"; name: string; isFavorite: boolean }
    >({
      query: ({ kind, name, isFavorite }) => ({
        url: `/me/favorites/${kind}/${encodeURIComponent(name)}`,
        method: isFavorite ? "PUT" : "DELETE",
        credentials: "include",
      }),
      async onQueryStarted(
        { kind, name, isFavorite },
        { dispatch, queryFulfilled },
      ) {
        // Update the star straight away, and put it back if the request fails
        const change = dispatch(
          api.util.updateQueryData("getFavorites", undefined, (favorites) => {
            const others = favorites[kind].filter((item) => item !== name);
            favorites[kind] = isFavorite ? [...others, name] : others;
          }),
        );
        queryFulfilled.catch(() => change.undo());

        await withToast(queryFulfilled, {
          error: "Failed to update your favorites.",
        });
      },
    }),
  }),
});

export const {
  useGetStandingsQuery,
  useGetRecentTeamStandingsQuery,
  useGetRecentTableStandingsQuery,
  useGetTopPlayersQuery,
  useGetHead2HeadQuery,
  useGet5H2HMatchesQuery,
  useGetMatchStatsQuery,
  useGetOddsQuery,
  useGetUpcomingMatchesQuery,
  useGetPastMatchesQuery,
  useGetTeamStandingsQuery,
  useGetSeasonTeamStatsQuery,
  useGetLast5TeamStatsQuery,
  useGetUpcomingHead2HeadQuery,
  useGetUpcomingMatchByIdQuery,
  useGetTeamByNameQuery,
  useGetLeagueByTeamQuery,
  useGetRecentMatchesQuery,
  useGetMatchFilterOptionsQuery,
  useGetSquadQuery,
  useGetSimulationQuery,
  useGetTeamsExpectedStandingsQuery,
  useGetHomeAwayMatchStatsQuery,
  useGetLiveMatchesQuery,
  useGetLiveMatchQuery,
  useGetUpcomingLineupsQuery,
  useGetLeagueTeamStatsQuery,
  useGetSearchResultsQuery,
  useGetSessionQuery,
  useGetFavoritesQuery,
  useSetFavoriteMutation,
} = api;

export const { endpoints } = api;
