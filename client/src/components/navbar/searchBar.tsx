"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { SEARCH_MAX_LENGTH } from "@epl/shared";
import { useGetSearchResultsQuery } from "@/state/api";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { leagueHref, teamHref } from "@/lib/links";
import { cn, getLeagueFile, getLogoFile } from "@/lib/utils";
import ItemLogo from "./itemLogo";

const DEBOUNCE_MS = 200;

type Item = { name: string; href: string; logo: string };

// Searches teams and leagues; picking a result opens its page.
// On phones it's only an icon, and the box covers the navbar while it has focus.
export default function SearchBar() {
  const router = useRouter();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);

  const query = text.trim();
  const searched = useDebouncedValue(query, DEBOUNCE_MS);
  const { data, isFetching, isError } = useGetSearchResultsQuery(
    { q: searched },
    { skip: searched === "" },
  );

  // While typing, the last results stay up until the new ones arrive
  const isSettled = query === searched && !isFetching;
  const results = searched === "" || isError ? undefined : data;

  const teams: Item[] = (results?.teams ?? []).map((name) => ({
    name,
    href: teamHref(name),
    logo: `/${getLogoFile(name)}`,
  }));
  const leagues: Item[] = (results?.leagues ?? []).map((name) => ({
    name,
    href: leagueHref(name),
    logo: getLeagueFile(name),
  }));
  const items = [...teams, ...leagues];

  let message: string | null = null;
  if (isSettled && isError) {
    message = "Search isn't working right now.";
  } else if (isSettled && items.length === 0) {
    message = "No teams or leagues found.";
  }

  const showPanel =
    isOpen && query !== "" && (items.length > 0 || message !== null);

  function close() {
    setText("");
    setIsOpen(false);
    inputRef.current?.blur();
  }

  function choose(item: Item) {
    close();
    router.push(item.href);
  }

  function handleInput(next: string) {
    setText(next);
    setIsOpen(true);
    setHighlighted(0);
  }

  // Move the highlight and keep it in view inside the scrolling list
  function moveHighlight(step: 1 | -1) {
    if (items.length === 0) return;
    const next = Math.min(Math.max(highlighted + step, 0), items.length - 1);
    setHighlighted(next);
    document
      .getElementById(`${listId}-${next}`)
      ?.scrollIntoView({ block: "nearest" });
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveHighlight(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveHighlight(-1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      // Not while results are still for the previous text, or it could open the wrong page
      if (showPanel && isSettled && items[highlighted]) {
        choose(items[highlighted]);
      }
    } else if (event.key === "Escape") {
      close();
    }
  }

  // `offset` is where the group starts in `items`, which the arrow keys move through
  function renderGroup(title: string, group: Item[], offset: number) {
    if (group.length === 0) return null;
    return (
      <div role="group" aria-label={title}>
        <p
          aria-hidden
          className="px-2.5 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400"
        >
          {title}
        </p>
        {group.map((item, i) => {
          const index = offset + i;
          return (
            <div
              key={item.name}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === highlighted}
              onMouseDown={(event) => event.preventDefault()} // keeps focus, so the panel stays for the click
              onClick={() => choose(item)}
              onMouseEnter={() => setHighlighted(index)}
              className={cn(
                "flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] text-gray-800 dark:text-gray-200",
                index === highlighted && "bg-gray-100 dark:bg-gray-700",
              )}
            >
              <ItemLogo src={item.logo} />
              <span className="truncate">{item.name}</span>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <>
      {/* Hidden from screen readers and the tab key, which reach the box itself */}
      <button
        type="button"
        aria-hidden
        tabIndex={-1}
        onClick={() => inputRef.current?.focus()}
        className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-white/85 transition-colors hover:bg-white/10 hover:text-white md:hidden"
      >
        <Search className="size-4" />
      </button>

      {/* See-through rather than removed on phones, so the icon can focus it */}
      <div
        role="search"
        className="pointer-events-none absolute inset-0 z-10 flex items-center bg-[#38003c] px-4 opacity-0 focus-within:pointer-events-auto focus-within:opacity-100 md:pointer-events-auto md:relative md:inset-auto md:w-48 md:bg-transparent md:px-0 md:opacity-100 dark:bg-gray-900 md:dark:bg-transparent"
      >
        <div className="relative w-full">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-white/60"
          />
          {/* 16px text on phones: iOS zooms the page in on anything smaller */}
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-label="Search teams and leagues"
            aria-expanded={showPanel}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={
              showPanel && items[highlighted]
                ? `${listId}-${highlighted}`
                : undefined
            }
            autoComplete="off"
            maxLength={SEARCH_MAX_LENGTH}
            value={text}
            placeholder="Search"
            onChange={(event) => handleInput(event.target.value)}
            onFocus={() => setIsOpen(true)}
            onBlur={() => setIsOpen(false)}
            onKeyDown={handleKeyDown}
            className="h-8 w-full rounded-md bg-white/10 pl-7 pr-2 text-base text-white scheme-dark outline-none ring-white/40 transition placeholder:text-white/60 hover:bg-white/15 focus:ring-2 md:h-7 md:text-[13px]"
          />
        </div>

        {showPanel && (
          <div className="absolute inset-x-2 top-full z-50 mt-1.5 max-h-[70vh] overflow-y-auto rounded-lg border border-gray-200 bg-white p-1.5 shadow-lg md:left-auto md:right-0 md:w-64 dark:border-gray-700 dark:bg-gray-800">
            {message && (
              <p
                role="status"
                className="px-2.5 py-1.5 text-[13px] text-gray-500 dark:text-gray-400"
              >
                {message}
              </p>
            )}
            <div id={listId} role="listbox" aria-label="Search results">
              {renderGroup("Teams", teams, 0)}
              {renderGroup("Leagues", leagues, teams.length)}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
