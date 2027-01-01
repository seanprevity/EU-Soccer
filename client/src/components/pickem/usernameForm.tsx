"use client";

import { useId, useState, type FormEvent } from "react";
import { usernameSchema } from "@epl/shared";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/pickem";
import { cn } from "@/lib/utils";
import { useSetUsernameMutation } from "@/state/api";

export function UsernameForm({
  initialName,
  submitLabel,
  onSaved,
  onCancel,
}: {
  initialName: string;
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
    <form onSubmit={handleSubmit} noValidate className="text-sm">
      <label
        htmlFor={`${id}-name`}
        className="text-xs font-semibold text-gray-700 dark:text-gray-300"
      >
        Username
      </label>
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
        className={cn(
          "mt-1 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-base transition outline-none focus:border-[#38003c] focus:ring-2 focus:ring-[#38003c]/25 dark:border-gray-600 dark:bg-gray-900 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/30",
          error !== null && "border-red-600 dark:border-red-400",
        )}
      />
      <p
        id={`${id}-help`}
        className="mt-1.5 text-xs text-gray-600 dark:text-gray-400"
      >
        3 to 20 letters, numbers or underscores.
      </p>
      <p
        id={`${id}-error`}
        role="alert"
        className="mt-1 text-xs font-medium text-red-700 dark:text-red-300"
      >
        {error}
      </p>
      <div className="mt-4 flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          className="cursor-pointer dark:hover:bg-gray-700"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          aria-disabled={isSaving}
          className="cursor-pointer bg-[#38003c] text-white hover:bg-[#38003c]/90 dark:bg-indigo-500 dark:hover:bg-indigo-400"
        >
          {isSaving ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
