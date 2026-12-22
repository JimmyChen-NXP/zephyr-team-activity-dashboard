import type { Metadata } from "next";

import { NxpLeaderboardPage } from "@/components/nxp-leaderboard-page";

export const metadata: Metadata = {
  title: "NXP Contributor Leaderboard | Zephyr Team Activity",
  description: "NXP contributors' ranks across the Zephyr Project, sourced from LFX Insights.",
};

export default function Page() {
  return <NxpLeaderboardPage />;
}
