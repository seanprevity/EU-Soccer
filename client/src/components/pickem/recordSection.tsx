"use client";

import { useState } from "react";
import Link from "next/link";
import type { PickemRecord } from "@epl/shared";
import { seasonLabel } from "@/components/matchHistory";
import { SegmentedTabs } from "@/components/segmentedTabs";
import { Button } from "@/components/ui/button";
import { addRecords, type Totals } from "@/lib/pickem";
import { LEAGUES } from "@/lib/utils";
import { useGetPickemRecordQuery, useGetSessionQuery } from "@/state/api";
import { card, note } from "./matchweekSection";
import { PickHistory } from "./pickHistory";

const ALL_TIME = "All time";
const TABS = [ALL_TIME, ...LEAGUES].map((tab) => ({ key: tab, label: tab }));

// Correct and wrong picks, like a team's record: "12 - 8"
function RecordSummary({ totals }: { totals: Totals }) {
  const { correct, scored, waiting } = totals;
  const wrong = scored - correct;

  return (
    <div className="text-center tabular-nums">
      <p className="text-2xl font-bold text-[#38003c] dark:text-gray-100">
        <span aria-hidden="true">
          {correct} - {wrong}
        </span>
        <span className="sr-only">
          {correct} correct, {wrong} wrong
        </span>
      </p>
      {waiting > 0 && (
        <p className="text-xs text-gray-600 dark:text-gray-300">
          {waiting} waiting
        </p>
      )}
    </div>
  );
}

// The tabs, and one card with the record and the picks behind it
function RecordDetails({ records }: { records: PickemRecord[] }) {
  // The API sends the newest season first
  const seasons = [...new Set(records.map((record) => record.season))];
  const [tab, setTab] = useState(ALL_TIME);
  const [season, setSeason] = useState(seasons[0]);

  const isAllTime = tab === ALL_TIME;
  const hasSeveralSeasons = seasons.length > 1;

  let shown = records;
  if (!isAllTime) {
    shown = records.filter(
      (record) => record.league === tab && record.season === season,
    );
  }

  return (
    <>
      <SegmentedTabs
        options={TABS}
        value={tab}
        onChange={setTab}
        ariaLabel="Record"
        size="sm"
      />

      <section aria-label={`My record: ${tab}`} className={card}>
        {!isAllTime && hasSeveralSeasons && (
          <div className="mb-3 flex justify-center">
            <select
              aria-label="Season"
              value={season}
              onChange={(event) => setSeason(event.target.value)}
              className="cursor-pointer rounded bg-gray-100 px-2 py-1 text-sm font-medium text-gray-800 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
            >
              {seasons.map((option) => (
                <option key={option} value={option}>
                  {seasonLabel(Number(option))}
                </option>
              ))}
            </select>
          </div>
        )}

        {shown.length === 0 && (
          <p className={note}>
            You didn&apos;t pick any {tab} matches in{" "}
            {seasonLabel(Number(season))}.
          </p>
        )}
        {shown.length > 0 && (
          <>
            <RecordSummary totals={addRecords(shown)} />
            <PickHistory
              season={isAllTime ? undefined : season}
              league={isAllTime ? undefined : tab}
              showSeason={isAllTime && hasSeveralSeasons}
            />
          </>
        )}
      </section>
    </>
  );
}

// The signed-in user's own record
export function RecordSection({
  signInHref,
  onOpenPicks,
}: {
  signInHref: string;
  onOpenPicks: () => void;
}) {
  const sessionQuery = useGetSessionQuery();
  const user = sessionQuery.data;
  // Fetched again on every visit, because matches are scored in the background
  const recordQuery = useGetPickemRecordQuery(undefined, {
    skip: !user,
    refetchOnMountOrArgChange: true,
  });
  const records = recordQuery.currentData;

  const queries = [sessionQuery, recordQuery];
  const failed = queries.filter((q) => q.isError && !q.currentData);

  function retry() {
    for (const query of failed) query.refetch();
  }

  if (failed.length > 0) {
    return (
      <section className={card}>
        <div role="alert" className={note}>
          <p className="mb-3">Couldn&apos;t load your record.</p>
          <Button variant="outline" onClick={retry} className="cursor-pointer">
            Try again
          </Button>
        </div>
      </section>
    );
  }

  // null means signed out. undefined means we don't know yet.
  if (user === null) {
    return (
      <section className={card}>
        <div className={note}>
          <p className="mb-2">Your record is only visible to you.</p>
          <Link
            href={signInHref}
            className="font-semibold text-[#38003c] underline underline-offset-2 dark:text-indigo-300"
          >
            Sign in to see your record
          </Link>
        </div>
      </section>
    );
  }

  if (!records) {
    return (
      <section className={card}>
        <p role="status" className={note}>
          Loading…
        </p>
      </section>
    );
  }

  if (records.length === 0) {
    return (
      <section className={card}>
        <div className={note}>
          <p className="mb-3">You haven&apos;t made any picks yet.</p>
          <Button
            variant="outline"
            onClick={onOpenPicks}
            className="cursor-pointer"
          >
            Make your first pick
          </Button>
        </div>
      </section>
    );
  }

  return <RecordDetails records={records} />;
}
