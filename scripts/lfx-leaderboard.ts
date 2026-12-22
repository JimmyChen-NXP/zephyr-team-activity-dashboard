import type { NxpLeaderboardRange } from "@/lib/nxp-leaderboard";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export async function collectNxpLeaderboardRange(
  range: Pick<NxpLeaderboardRange, "days" | "startDate" | "endDate">,
  roster: ReadonlyArray<{ login: string; name: string }>,
  fetchPage: (offset: number) => Promise<unknown>,
): Promise<NxpLeaderboardRange> {
  const rosterByLogin = new Map(roster.map((member) => [member.login.toLowerCase(), member]));
  const contributors: NxpLeaderboardRange["contributors"] = [];
  let totalContributors: number | undefined;
  let offset = 0;

  do {
    const page = await fetchPage(offset);
    if (!isRecord(page) || !isRecord(page.meta) || !Array.isArray(page.data) ||
      page.meta.offset !== offset || !isCount(page.meta.total) ||
      (totalContributors !== undefined && page.meta.total !== totalContributors) ||
      (page.data.length === 0 && offset < page.meta.total) || offset + page.data.length > page.meta.total) {
      throw new Error(`Invalid LFX Insights leaderboard page for ${range.days} days at offset ${offset}.`);
    }

    totalContributors = page.meta.total;
    for (const [index, row] of page.data.entries()) {
      if (!isRecord(row) || !isCount(row.contributions) ||
        (row.githubHandleArray != null && (!Array.isArray(row.githubHandleArray) ||
          !row.githubHandleArray.every((handle) => typeof handle === "string")))) {
        throw new Error(`Invalid LFX Insights contributor for ${range.days} days at rank ${offset + index + 1}.`);
      }

      const members = (row.githubHandleArray ?? [])
        .map((handle: string) => handle.toLowerCase());
      const member = members
        .map((handle: string) => rosterByLogin.get(handle))
        .find((match) => match !== undefined);
      if (member) {
        contributors.push({
          rank: offset + index + 1,
          login: member.login,
          name: member.name,
          contributions: row.contributions,
        });
        // Insights can associate the same GitHub login with multiple ranked profiles.
        for (const handle of members) rosterByLogin.delete(handle);
      }
    }
    offset += page.data.length;
  } while (offset < totalContributors);

  return { ...range, totalContributors, contributors };
}
