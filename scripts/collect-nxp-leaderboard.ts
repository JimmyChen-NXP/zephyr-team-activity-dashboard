import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  NXP_LEADERBOARD_RANGES,
  ZEPHYR_INSIGHTS_URL,
  type NxpLeaderboardSnapshot,
} from "@/lib/nxp-leaderboard";
import { loadRoster } from "@/lib/roster";
import { collectNxpLeaderboardRange } from "./lfx-leaderboard";

const endpoint = new URL("/api/widget/contributors/contributor-leaderboard", ZEPHYR_INSIGHTS_URL);

async function main() {
  const roster = await loadRoster();
  if (roster.length === 0) throw new Error("Cannot collect the LFX leaderboard with an empty NXP roster.");

  const now = new Date();
  const endDate = now.toISOString().slice(0, 10);
  const ranges = await Promise.all(NXP_LEADERBOARD_RANGES.map(async ({ days }) => {
    const start = new Date(`${endDate}T00:00:00Z`);
    start.setUTCDate(start.getUTCDate() - days);
    const startDate = start.toISOString().slice(0, 10);
    return collectNxpLeaderboardRange({ days, startDate, endDate }, roster, async (offset) => {
      const url = new URL(endpoint);
      url.search = new URLSearchParams({
        project: "zep",
        startDate,
        endDate,
        includeCollaborations: "false",
        limit: "100",
        offset: String(offset),
      }).toString();
      const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (!response.ok) throw new Error(`LFX Insights returned HTTP ${response.status} for ${days} days at offset ${offset}.`);
      return response.json();
    });
  }));
  const snapshot: NxpLeaderboardSnapshot = { generatedAt: now.toISOString(), ranges };
  const output = path.join(process.env.SNAPSHOT_OUT_DIR ?? "public", "snapshots");
  await mkdir(output, { recursive: true });
  await writeFile(path.join(output, "nxp-leaderboard.json"), JSON.stringify(snapshot, null, 2), "utf8");
  for (const range of ranges) {
    console.log(`[collect-nxp-leaderboard] ${range.days} days: ${range.contributors.length} NXP matches out of ${range.totalContributors} Zephyr contributors.`);
  }
}

main().catch((error: unknown) => {
  console.error("[collect-nxp-leaderboard]", error);
  process.exitCode = 1;
});
