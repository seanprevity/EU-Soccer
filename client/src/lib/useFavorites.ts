import type { Favorites } from "@epl/shared";
import { useGetFavoritesQuery, useGetSessionQuery } from "@/state/api";

const NO_FAVORITES: Favorites = { teams: [], leagues: [] };

// The signed-in user's favorites. Empty while loading, or when signed out.
export function useFavorites(): Favorites {
  const { data: user } = useGetSessionQuery();
  const { data: favorites } = useGetFavoritesQuery(undefined, { skip: !user });
  return favorites ?? NO_FAVORITES;
}
