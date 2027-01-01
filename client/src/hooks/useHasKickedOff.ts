import { useEffect, useState } from "react";

export function hasKickedOff(kickoff: string): boolean {
  return new Date(kickoff).getTime() <= Date.now();
}

// Turns true when the kick-off time passes. Checks the clock every second rather than
// setting one long timer, which would run late if the computer went to sleep.
export function useHasKickedOff(kickoff: string): boolean {
  const [started, setStarted] = useState(() => hasKickedOff(kickoff));

  useEffect(() => {
    const timer = setInterval(() => setStarted(hasKickedOff(kickoff)), 1000);
    return () => clearInterval(timer);
  }, [kickoff]);

  return started;
}
