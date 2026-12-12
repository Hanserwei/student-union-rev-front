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
import { RankMedal } from "./rank-medal";

export function LeaderboardPanel({ owner }: { owner: string | undefined }): ReactElement {
  const board = useQuery(leaderboardOptions(owner));
  if (board.isPending) return <ReaderSkeleton />;
  if (board.isError) return <QueryError error={board.error} retry={() => void board.refetch()} />;
  const { entries, myRankPosition, statDate, telegramBound, updateFrequency } = board.data;
  return (
    <section aria-label="最近发言榜单" className="grid min-w-0 gap-3">
      <header className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="min-w-0">
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            <time dateTime={statDate}>{rankingDate(statDate)}</time> · UTC 自然日
          </p>
          {updateFrequency && (
            <p className="mt-1 wrap-anywhere text-xs text-muted-foreground">{updateFrequency}</p>
          )}
        </div>
        <div className="grid justify-items-end gap-1">
          <strong className="text-sm font-semibold text-primary tabular-nums">
            我的名次 <span>{myRankPosition != null ? `第 ${myRankPosition} 名` : "暂无名次"}</span>
          </strong>
          {telegramBound && <span className="text-xs text-muted-foreground">Telegram 已绑定</span>}
        </div>
      </header>
      {!telegramBound && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 rounded-xl bg-surface-subtle px-3 py-1 text-sm text-accent-foreground">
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
        <ol
          aria-label="发言前十名"
          className="divide-y divide-border/75 rounded-2xl bg-surface-subtle px-4 py-1"
        >
          {entries.slice(0, 10).map((entry) => (
            <li
              key={entry.rankPosition}
              className="flex min-w-0 items-center gap-3 py-2.5 first:pt-3.5"
            >
              <RankMedal rank={entry.rankPosition} />
              <PublicAvatar src={entry.avatarUrl} />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {entry.displayName || "会员"}
              </span>
              <span className="max-w-1/3 text-base font-semibold tabular-nums wrap-anywhere">
                {entry.messageCount}{" "}
                <span className="text-xs font-normal text-muted-foreground">条发言</span>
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
