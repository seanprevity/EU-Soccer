import { notFound } from "next/navigation";
import { LEAGUES } from "@/lib/utils";
import { LeagueView } from "@/components/league/leagueView";

type Props = { params: Promise<{ name: string }> };

// URLs use underscores for spaces, like the team pages: /league/Premier_League
function leagueFromParam(name: string): string {
  return decodeURIComponent(name).split("_").join(" ");
}

function isLeague(name: string): boolean {
  const leagues: readonly string[] = LEAGUES;
  return leagues.includes(name);
}

export async function generateMetadata({ params }: Props) {
  const { name } = await params;
  return { title: leagueFromParam(name) };
}

export default async function LeaguePage({ params }: Props) {
  const { name } = await params;
  const league = leagueFromParam(name);

  if (!isLeague(league)) {
    notFound();
  }

  return <LeagueView league={league} />;
}
