"use client";

import { useEffect, useId, useRef } from "react";
import { useGetProfileQuery } from "@/state/api";
import { UsernameForm } from "./usernameForm";

// Chooses or changes the pick 'em username. Render it to open it.
export function UsernameDialog({
  title,
  submitLabel,
  onSaved,
  onClose,
}: {
  title: string;
  submitLabel: string;
  onSaved?: () => void;
  onClose: () => void; // however it closes, saved or not
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Loaded here rather than in the navbar, so other pages don't request it
  const { data: profile, isLoading } = useGetProfileQuery();

  // showModal also handles Escape, and keeps the keyboard focus inside
  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  function close() {
    dialogRef.current?.close();
  }

  function handleSaved() {
    close();
    onSaved?.();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-gray-200 bg-white p-5 text-gray-900 shadow-xl backdrop:bg-black/60 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
    >
      <h2 id={titleId} className="text-lg font-bold">
        {title}
      </h2>
      <p className="mt-1 mb-4 text-sm text-gray-600 dark:text-gray-300">
        This is the name other players see. You can change it at any time.
      </p>

      {isLoading ? (
        <p role="status" className="text-center text-sm">
          Loading…
        </p>
      ) : (
        <UsernameForm
          initialName={profile?.username ?? ""}
          submitLabel={submitLabel}
          onSaved={handleSaved}
          onCancel={close}
        />
      )}
    </dialog>
  );
}
