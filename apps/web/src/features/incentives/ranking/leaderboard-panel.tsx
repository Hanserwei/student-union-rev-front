import { Button } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Send } from "lucide-react";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { PublicAvatar } from "../../../lib/public-avatar";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { rankingDate } from "./format";
import { leaderboardOptions } from "./queries";

export function LeaderboardPanel({ owner }: { owner: string | undefined }): ReactElement {
  const board = useQuery(leaderboardOptions(owner));
  if (board.isPending) return <ReaderSkeleton />;
  if (board.isError) return <QueryError error={board.error} retry={() => void board.refetch()} />;
  const { entries, myRankPosition, statDate, telegramBound, updateFrequency } = board.data;
  return (
    <section
      aria-label="最近发言榜单"
      className="grid gap-4 rounded-xl border border-border bg-card p-4"
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold">最近发言榜单</h2>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            <time dateTime={statDate}>{rankingDate(statDate)}</time> · UTC 自然日
          </p>
          {updateFrequency && (
            <p className="mt-1 wrap-anywhere text-xs text-muted-foreground">{updateFrequency}</p>
          )}
        </div>
        <div className="grid justify-items-end gap-0.5">
          <span className="text-xs text-muted-foreground">我的名次</span>
          <strong className="text-sm font-semibold text-primary tabular-nums">
            {myRankPosition != null ? `第 ${myRankPosition} 名` : "暂无名次"}
          </strong>
          {telegramBound && <span className="text-xs text-muted-foreground">Telegram 已绑定</span>}
        </div>
      </header>
      {!telegramBound && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 rounded-lg bg-accent px-3 py-1 text-sm text-accent-foreground">
          <span>尚未绑定 Telegram</span>
          <Link
            to="/me/security"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-1 font-medium text-primary active:bg-muted"
          >
            <Send size={15} aria-hidden />
            去绑定 Telegram
          </Link>
        </div>
      )}
      {entries?.length ? (
        <ol aria-label="发言前十名" className="divide-y divide-border">
          {entries.slice(0, 10).map((entry) => (
            <li key={entry.rankPosition} className="flex min-w-0 items-center gap-2.5 py-2">
              <span
                className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums ${entry.rankPosition <= 3 ? "bg-accent text-primary" : "bg-muted text-muted-foreground"}`}
              >
                <span className="sr-only">第</span>
                {entry.rankPosition}
                <span className="sr-only">名</span>
              </span>
              <PublicAvatar src={entry.avatarUrl} />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {entry.displayName || "会员"}
              </span>
              <span className="shrink-0 text-sm tabular-nums">
                {entry.messageCount} <span className="text-xs text-muted-foreground">条发言</span>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <BrowseEmpty title="当天暂时没有发言排名">
          <Button variant="outline" onClick={() => void board.refetch()}>
            刷新榜单
          </Button>
        </BrowseEmpty>
      )}
    </section>
  );
}
