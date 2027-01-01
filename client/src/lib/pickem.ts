import {
  apiErrorSchema,
  type MyPick,
  type PickChoice,
  type PickemMatch,
  type Standing,
} from "@epl/shared";
import { LEAGUES } from "@/lib/utils";

export const PICK_CHOICES: PickChoice[] = ["home", "draw", "away"];

// ?league=Serie_A -> "Serie A". Anything that isn't a real league becomes the first one.
export function leagueFromParam(param: string | null): string {
  const league = (param ?? "").split("_").join(" ");
  return LEAGUES.includes(league) ? league : LEAGUES[0];
}

export function choiceLabel(match: PickemMatch, choice: PickChoice): string {
  if (choice === "home") return match.homeTeam;
  if (choice === "away") return match.awayTeam;
  return "Draw";
}

// Which pick was right, or null until the match has finished
export function getResult(match: PickemMatch): PickChoice | null {
  const { homeScore, awayScore } = match;
  if (homeScore === null || awayScore === null) return null;
  if (homeScore > awayScore) return "home";
  if (homeScore < awayScore) return "away";
  return "draw";
}

export function findMyPick(
  picks: MyPick[],
  match: PickemMatch,
): PickChoice | null {
  for (const { homeTeam, awayTeam, pick } of picks) {
    if (homeTeam === match.homeTeam && awayTeam === match.awayTeam) return pick;
  }
  return null;
}

// Each team's wins, draws and losses this season: "12W 3D 4L"
export function getRecords(standings: Standing[]): Map<string, string> {
  const records = new Map<string, string>();
  for (const { name, type, won, draw, lost } of standings) {
    // The table also has separate home and away rows
    if (type === "TOTAL") records.set(name, `${won}W ${draw}D ${lost}L`);
  }
  return records;
}

// Uses the final scores, like the rows do, because the server marks picks up to a few hours later
export function countCorrect(matches: PickemMatch[], picks: MyPick[]) {
  let correct = 0;
  let scored = 0;
  for (const match of matches) {
    const result = getResult(match);
    const myPick = findMyPick(picks, match);
    if (result === null || myPick === null) continue;
    scored++;
    if (myPick === result) correct++;
  }
  return { correct, scored };
}

// The API writes its 409 messages for people to read. Anything else gets our own words.
export function getErrorMessage(error: unknown, fallback: string): string {
  const { status, data } = error as { status?: unknown; data?: unknown };
  if (status === 401) return "Your sign-in has expired. Please sign in again.";
  if (status !== 409) return fallback;
  const body = apiErrorSchema.safeParse(data);
  return body.success ? body.data.error : fallback;
}
