export const ZEPHYR_INSIGHTS_URL = "https://insights.linuxfoundation.org/project/zep/contributors";

export const NXP_LEADERBOARD_RANGES = [
  { days: 30, label: "Last 30 days" },
  { days: 90, label: "Last 90 days" },
  { days: 365, label: "Last 365 days" },
] as const;

export type NxpLeaderboardDays = (typeof NXP_LEADERBOARD_RANGES)[number]["days"];

export type NxpLeaderboardEntry = {
  rank: number;
  login: string;
  name: string;
  contributions: number;
};

export type NxpLeaderboardRange = {
  days: NxpLeaderboardDays;
  startDate: string;
  endDate: string;
  totalContributors: number;
  contributors: NxpLeaderboardEntry[];
};

export type NxpLeaderboardSnapshot = {
  generatedAt: string;
  ranges: NxpLeaderboardRange[];
};
