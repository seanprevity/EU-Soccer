"use client";

import { useState } from "react";
import { UsernameForm } from "./usernameForm";

export function PlayerBar({ username }: { username: string }) {
  const [isChanging, setIsChanging] = useState(false);

  if (isChanging) {
    return (
      <UsernameForm
        initialName={username}
        submitLabel="Save"
        onSaved={() => setIsChanging(false)}
        onCancel={() => setIsChanging(false)}
      />
    );
  }

  return (
    <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-300">
      Playing as <strong>{username}</strong>{" "}
      <button
        type="button"
        onClick={() => setIsChanging(true)}
        aria-label="Change username"
        className="cursor-pointer rounded px-1 font-medium text-[#38003c] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-gray-500 dark:text-indigo-300"
      >
        Change
      </button>
    </p>
  );
}
