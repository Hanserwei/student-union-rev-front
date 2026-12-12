import type { ReactElement } from "react";
import { useMemberKey } from "../../../lib/member-api";
import { LeaderboardPanel } from "./leaderboard-panel";
import { RankingRewards } from "./ranking-rewards";
import { WeeklyRanking } from "./weekly-ranking";

export function RankingPage(): ReactElement {
  const owner = useMemberKey();
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">最近发言榜单</h1>
        <RankingRewards owner={owner} />
      </div>
      <LeaderboardPanel owner={owner} />
      <WeeklyRanking owner={owner} />
    </div>
  );
}
