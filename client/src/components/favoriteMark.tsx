"use client";

import { Star } from "lucide-react";
import { useFavorites } from "@/lib/useFavorites";

// A small gray star beside a favorite team or league. Only a label: it can't be clicked.
export default function FavoriteMark({
  kind,
  name,
}: {
  kind: "teams" | "leagues";
  name: string;
}) {
  const favorites = useFavorites();
  if (!favorites[kind].includes(name)) return null;

  const label = kind === "teams" ? "Favorite team" : "Favorite league";

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className="inline-block shrink-0 align-[-1px] text-gray-400 dark:text-gray-500"
    >
      <Star className="size-3 fill-current" />
    </span>
  );
}
