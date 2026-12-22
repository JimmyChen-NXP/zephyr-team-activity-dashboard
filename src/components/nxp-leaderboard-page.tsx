"use client";

import { useEffect, useState } from "react";

import { ActivityPageNav } from "@/components/activity-page-nav";
import { withBasePath } from "@/lib/base-path";
import {
  NXP_LEADERBOARD_RANGES,
  ZEPHYR_INSIGHTS_URL,
  type NxpLeaderboardDays,
  type NxpLeaderboardEntry,
  type NxpLeaderboardSnapshot,
} from "@/lib/nxp-leaderboard";

const number = new Intl.NumberFormat("en-US");
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 2 });
const shareColors = ["#38bdf8", "#34d399", "#fbbf24", "#a78bfa", "#fb7185", "#f97349"];

function ContributionShareChart({ entries, total }: { entries: NxpLeaderboardEntry[]; total: number }) {
  const leaders = entries.filter((entry) => entry.contributions > 0)
    .sort((a, b) => b.contributions - a.contributions || a.rank - b.rank)
    .slice(0, shareColors.length);
  const slices = leaders.map((entry, index) => ({
    key: entry.login,
    label: entry.name,
    count: entry.contributions,
    color: shareColors[index],
  }));
  const others = total - leaders.reduce((sum, entry) => sum + entry.contributions, 0);
  if (others > 0) slices.push({ key: "other-nxp", label: "Other NXP contributors", count: others, color: "#64748b" });

  let cumulative = 0;
  const stops = slices.map(({ count, color }) => {
    const start = cumulative / total * 100;
    cumulative += count;
    return `${color} ${start}% ${cumulative / total * 100}%`;
  });

  return (
    <figure className="nxp-share-chart">
      <figcaption className="nxp-share-caption">
        <h2>NXP contribution breakdown</h2>
        <p className="token-copy">Top contributors shown individually; smaller shares are grouped.</p>
      </figcaption>
      <div className="nxp-share-donut" aria-hidden="true" style={{ backgroundImage: `conic-gradient(${stops.join(", ")})` }}>
        <div>
          <strong>{number.format(total)}</strong>
          <span>Total contributions</span>
        </div>
      </div>
      <ul className="nxp-share-legend" aria-label="Shares of NXP contributions">
        {slices.map(({ key, label, count, color }) => (
          <li key={key}>
            <span className="nxp-share-swatch" style={{ backgroundColor: color }} aria-hidden="true" />
            <span>{label}</span>
            <strong>{percent.format(count / total)}</strong>
          </li>
        ))}
      </ul>
    </figure>
  );
}

export function NxpLeaderboardPage() {
  const [days, setDays] = useState<NxpLeaderboardDays>(90);
  const [snapshot, setSnapshot] = useState<NxpLeaderboardSnapshot>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(withBasePath("/snapshots/nxp-leaderboard.json"), {
          signal: controller.signal,
        });
        if (response.status === 404) {
          setError("The first leaderboard snapshot is not published yet.");
          return;
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data: NxpLeaderboardSnapshot = await response.json();
        setSnapshot(data);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Could not load the NXP leaderboard snapshot", error);
        setError("Could not load the leaderboard snapshot.");
      }
    }

    void load();
    return () => controller.abort();
  }, []);

  const range = snapshot?.ranges.find((item) => item.days === days);
  const totalNxpContributions = range?.contributors.reduce((sum, entry) => sum + entry.contributions, 0) ?? 0;

  return (
    <div className="dashboard-shell nxp-leaderboard">
      <header className="title-bar">
        <span className="title-bar-name">Zephyr team activity</span>
        {snapshot && (
          <span className="title-bar-timestamp">Updated {snapshot.generatedAt.slice(0, 10)} UTC</span>
        )}
        <ActivityPageNav currentView="nxp-leaderboard" />
      </header>

      <main className="panel table-panel nxp-leaderboard-panel" aria-labelledby="nxp-leaderboard-title">
        <div className="nxp-leaderboard-header">
          <div>
            <p className="eyebrow">Zephyr Project / All repositories</p>
            <h1 id="nxp-leaderboard-title">NXP contributor leaderboard</h1>
            <p className="token-copy">
              Global Zephyr ranks from{" "}
              <a className="table-link" href={`${ZEPHYR_INSIGHTS_URL}#contributors-leaderboard`}>
                LFX Insights
              </a>
              . Only GitHub accounts matched to the NXP roster are shown.
            </p>
          </div>
          <label>
            <span>Time period</span>
            <select
              value={days}
              onChange={(event) => {
                const selected = NXP_LEADERBOARD_RANGES.find((item) => String(item.days) === event.target.value);
                if (selected) setDays(selected.days);
              }}
            >
              {NXP_LEADERBOARD_RANGES.map(({ days, label }) => (
                <option key={days} value={days}>{label}</option>
              ))}
            </select>
          </label>
        </div>

        {error && <p role="status" className="token-copy">{error}</p>}
        {!snapshot && !error && <p role="status" className="token-copy">Loading leaderboard...</p>}
        {snapshot && !range && <p role="status" className="token-copy">This time period is missing from the snapshot.</p>}
        {range && snapshot && (
          <>
            <p className="nxp-leaderboard-coverage" role="status">
              <strong>{number.format(range.contributors.length)} NXP</strong>
              {" / "}{number.format(range.totalContributors)} Zephyr contributors
              <span>{range.startDate} to {range.endDate} UTC</span>
            </p>
            {totalNxpContributions > 0 && (
              <ContributionShareChart entries={range.contributors} total={totalNxpContributions} />
            )}
            {range.contributors.length > 0 ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Zephyr rank</th>
                      <th scope="col">NXP contributor</th>
                      <th scope="col">Contributions</th>
                      <th scope="col">Share of NXP contributions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {range.contributors.map((entry) => (
                      <tr key={entry.rank}>
                        <td className="nxp-leaderboard-rank">#{number.format(entry.rank)}</td>
                        <td>
                          <a className="table-link" href={`https://github.com/${encodeURIComponent(entry.login)}`}>
                            {entry.name}
                          </a>{" "}
                          <span className="muted">@{entry.login}</span>
                        </td>
                        <td>{number.format(entry.contributions)}</td>
                        <td>{totalNxpContributions > 0 ? percent.format(entry.contributions / totalNxpContributions) : "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="token-copy">No NXP roster members were found in this time period.</p>
            )}
          </>
        )}
      </main>
    </div>
  );
}
