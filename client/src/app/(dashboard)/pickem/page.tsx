import { Suspense } from "react";
import type { Metadata } from "next";
import { PickemView } from "@/components/pickem/pickemView";

export const metadata: Metadata = { title: "Pick 'em" };

export default function PickemPage() {
  // Reading the league from the URL needs a Suspense boundary
  return (
    <Suspense>
      <PickemView />
    </Suspense>
  );
}
