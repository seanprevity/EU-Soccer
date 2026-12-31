"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

// A button that opens a small panel. Closes on Escape, an outside click, or a click inside.
export default function Dropdown({
  label,
  trigger,
  triggerClassName,
  children,
}: {
  label: string; // read out by screen readers
  trigger: React.ReactNode;
  triggerClassName: string;
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: PointerEvent) {
      const clickedInside = containerRef.current?.contains(
        event.target as Node,
      );
      if (!clickedInside) setIsOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    // On phones the panel lines up with the screen edge instead of the button, so it always fits
    <div ref={containerRef} className="sm:relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className={triggerClassName}
      >
        {trigger}
      </button>

      {/* Hidden rather than removed, so the sign-out form still submits as the panel closes */}
      <div
        onClick={() => setIsOpen(false)}
        className={cn(
          "absolute right-2 top-full z-50 mt-1.5 w-56 rounded-lg border border-gray-200 bg-white p-1.5 shadow-lg sm:right-0 dark:border-gray-700 dark:bg-gray-800",
          !isOpen && "hidden",
        )}
      >
        {children}
      </div>
    </div>
  );
}
