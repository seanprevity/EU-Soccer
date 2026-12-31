type Favorites = { teams: string[]; leagues: string[] };

const NO_FAVORITES: Favorites = { teams: [], leagues: [] };

// Only for building the menu locally. Production never shows these.
const SAMPLE_FAVORITES: Favorites = {
  teams: ["Arsenal", "Everton"],
  leagues: ["Premier League", "Serie A"],
};

// TODO: replace the body with the GET /me/favorites query once the API has it
export function useFavorites(): Favorites {
  if (process.env.NODE_ENV === "development") return SAMPLE_FAVORITES;
  return NO_FAVORITES;
}
