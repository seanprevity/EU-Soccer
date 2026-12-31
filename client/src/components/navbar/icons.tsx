const icon = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.25,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function ChevronDown({ className }: { className?: string }) {
  return (
    <svg {...icon} className={className}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export function ChevronUp({ className }: { className?: string }) {
  return (
    <svg {...icon} className={className}>
      <path d="M6 15l6-6 6 6" />
    </svg>
  );
}

export function Star({ className }: { className?: string }) {
  return (
    <svg {...icon} className={className}>
      <path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8L3.5 9.7l5.9-.9L12 3.5z" />
    </svg>
  );
}

export function MenuLines({ className }: { className?: string }) {
  return (
    <svg {...icon} className={className}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}
