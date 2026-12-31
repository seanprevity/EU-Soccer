"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Star } from "lucide-react";
import {
  useGetFavoritesQuery,
  useGetSessionQuery,
  useSetFavoriteMutation,
} from "@/state/api";
import { cn } from "@/lib/utils";

const buttonClass =
  "flex size-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-gray-200 focus-visible:outline-2 focus-visible:outline-amber-500 dark:hover:bg-gray-700";
const emptyStar =
  "text-gray-400 hover:text-amber-500 dark:text-gray-500 dark:hover:text-amber-400";
const filledStar = "text-amber-500 dark:text-amber-400";

// A star that adds or removes a favorite. Signed-out visitors go to the sign-in page and back.
export default function FavoriteButton({
  kind,
  name,
}: {
  kind: "teams" | "leagues";
  name: string;
}) {
  const pathname = usePathname();
  const { data: user, isLoading: isSessionLoading } = useGetSessionQuery();
  const { data: favorites } = useGetFavoritesQuery(undefined, { skip: !user });
  const [setFavorite, { isLoading: isSaving }] = useSetFavoriteMutation();

  if (!user && !isSessionLoading) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent(pathname)}`}
        aria-label={`Sign in to add ${name} to your favorites`}
        title="Sign in to add favorites"
        className={cn(buttonClass, emptyStar)}
      >
        <Star className="size-5" />
      </Link>
    );
  }

  const isFavorite = favorites?.[kind].includes(name) ?? false;

  return (
    <button
      type="button"
      aria-label={`Favorite ${name}`}
      aria-pressed={isFavorite}
      title={isFavorite ? "Remove from favorites" : "Add to favorites"}
      disabled={!favorites || isSaving}
      onClick={() => setFavorite({ kind, name, isFavorite: !isFavorite })}
      className={cn(
        buttonClass,
        "cursor-pointer disabled:cursor-default",
        isFavorite ? filledStar : emptyStar,
      )}
    >
      <Star className={cn("size-5", isFavorite && "fill-current")} />
    </button>
  );
}
