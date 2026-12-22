import { describe, expect, it, vi } from "vitest";

import { collectNxpLeaderboardRange } from "../scripts/lfx-leaderboard";

const range = { days: 30, startDate: "2026-11-22", endDate: "2026-12-22" } as const;
const roster = [
  { login: "First-NXP", name: "First" },
  { login: "second-nxp", name: "Second" },
];

describe("collectNxpLeaderboardRange", () => {
  it("preserves upstream positions including ties and page offsets, exposing only roster matches", async () => {
    const fetchPage = vi.fn()
      .mockResolvedValueOnce({
        meta: { offset: 0, total: 5 },
        data: [
          { contributions: 20, githubHandleArray: ["outside"] },
          { contributions: 20, githubHandleArray: ["alias", "first-nxp"], email: "not-published@example.test" },
        ],
      })
      .mockResolvedValueOnce({
        meta: { offset: 2, total: 5 },
        data: [
          { contributions: 12, githubHandleArray: null },
          { contributions: 9, githubHandleArray: ["First-NXP"] },
          { contributions: 8, githubHandleArray: ["SECOND-NXP"] },
        ],
      });

    await expect(collectNxpLeaderboardRange(range, roster, fetchPage)).resolves.toEqual({
      ...range,
      totalContributors: 5,
      contributors: [
        { rank: 2, login: "First-NXP", name: "First", contributions: 20 },
        { rank: 5, login: "second-nxp", name: "Second", contributions: 8 },
      ],
    });
    expect(fetchPage.mock.calls).toEqual([[0], [2]]);
  });

  it("distinguishes an empty period from an incomplete upstream leaderboard", async () => {
    const fetchPage = vi.fn().mockResolvedValueOnce({ meta: { offset: 0, total: 0 }, data: [] });
    await expect(collectNxpLeaderboardRange(range, roster, fetchPage)).resolves.toMatchObject({
      totalContributors: 0,
      contributors: [],
    });

    fetchPage.mockResolvedValueOnce({ meta: { offset: 0, total: 1 }, data: [] });
    await expect(collectNxpLeaderboardRange(range, roster, fetchPage)).rejects.toThrow("at offset 0");
  });
});
