import type { Favorites } from "@epl/shared";
import { useGetFavoritesQuery, useGetSessionQuery } from "@/state/api";

const NO_FAVORITES: Favorites = { teams: [], leagues: [] };

// The signed-in user's favorites. Empty while loading, or when signed out.
export function useFavorites(): Favorites {
  const { data: user } = useGetSessionQuery();
  const { data: favorites } = useGetFavoritesQuery(undefined, { skip: !user });
  return favorites ?? NO_FAVORITES;
}

// True until we know whether someone is signed in and, if so, what their favorites are
export function useFavoritesLoading(): boolean {
  const { data: user, isLoading: isSessionLoading } = useGetSessionQuery();
  const { isLoading: isFavoritesLoading } = useGetFavoritesQuery(undefined, {
    skip: !user,
  });
  return isSessionLoading || isFavoritesLoading;
}
