import Image from "next/image";
import { getLogoFile } from "@/lib/utils";

export function TeamLogo({ team, size = 20 }: { team: string; size?: number }) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <Image
        src={`/${getLogoFile(team)}`}
        alt={`${team} logo`}
        fill
        className="object-contain"
      />
    </div>
  );
}
