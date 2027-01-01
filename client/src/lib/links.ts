// Page addresses use underscores for spaces: /team/Aston_Villa, /league/Serie_A
function toSlug(name: string): string {
  return name.split(" ").join("_");
}

export function teamHref(team: string): string {
  return `/team/${toSlug(team)}`;
}

export function leagueHref(league: string): string {
  return `/league/${toSlug(league)}`;
}

export function pickemHref(league: string): string {
  return `/pickem?league=${toSlug(league)}`;
}
