"use client";

import { useId, useState, type FormEvent } from "react";
import { usernameSchema } from "@epl/shared";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/pickem";
import { useSetUsernameMutation } from "@/state/api";

export function UsernameForm({
  initialName = "",
  submitLabel,
  onSaved,
  onCancel,
}: {
  initialName?: string;
  submitLabel: string;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const id = useId();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [setUsername, { isLoading: isSaving }] = useSetUsernameMutation();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (isSaving) return;

    const parsed = usernameSchema.safeParse(name);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }

    setError(null);
    try {
      await setUsername({ username: parsed.data }).unwrap();
    } catch (failure) {
      setError(
        getErrorMessage(failure, "Couldn't save your username. Try again."),
      );
      return;
    }
    onSaved();
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-3 rounded-md bg-gray-100 p-3 text-sm dark:bg-gray-700"
    >
      <label htmlFor={`${id}-name`} className="font-semibold">
        Choose a username
      </label>
      <p
        id={`${id}-help`}
        className="mt-1 text-xs text-gray-600 dark:text-gray-300"
      >
        Everyone can see it next to your picks. You can change it later.
      </p>
      <input
        id={`${id}-name`}
        value={name}
        onChange={(event) => setName(event.target.value)}
        autoFocus
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        aria-describedby={`${id}-help ${id}-error`}
        aria-invalid={error !== null}
        // 16px text, or iPhones zoom in on focus
        className="mt-2 w-full rounded border border-gray-400 bg-white px-3 py-2 text-base dark:border-gray-500 dark:bg-gray-800"
      />
      <p
        id={`${id}-error`}
        role="alert"
        className="mt-1 text-red-700 dark:text-red-300"
      >
        {error}
      </p>
      <div className="mt-2 flex gap-2">
        <Button type="submit" aria-disabled={isSaving} className="cursor-pointer">
          {isSaving ? "Saving…" : submitLabel}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          className="cursor-pointer"
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
