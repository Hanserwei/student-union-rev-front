import { Skeleton } from "@student-union/ui";
import { lazy, type ReactElement, Suspense } from "react";

// 通知在车库首页默认收起，首次展示正文时才加载 Markdown 解析与净化器。
const CommonMark = lazy(async () => ({
  default: (await import("@student-union/domain/common-mark")).CommonMark,
}));

const typography = [
  "min-w-0 space-y-4 wrap-anywhere text-[15px] leading-[1.85] tabular-nums",
  "[&_:is(h1,h2,h3,h4,h5,h6)]:font-semibold [&_:is(h1,h2,h3,h4,h5,h6)]:leading-snug",
  "[&>:is(h1,h2,h3,h4,h5,h6):not(:first-child)]:mt-7",
  "[&_h1]:text-lg [&_h2]:text-base [&_h3]:text-base [&_strong]:font-semibold",
  "[&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:decoration-primary/50 [&_a]:underline-offset-4",
  "[&_blockquote]:space-y-2 [&_blockquote]:rounded-r-xl [&_blockquote]:border-s-[3px] [&_blockquote]:border-primary/60 [&_blockquote]:bg-muted [&_blockquote]:px-4 [&_blockquote]:py-3 [&_blockquote]:text-secondary-foreground",
  "[&_hr]:my-7 [&_hr]:border-border/75 [&_img]:mx-auto [&_img]:max-w-full [&_img]:rounded-xl",
  "[&_ol]:list-decimal [&_ol]:ps-5 [&_ul]:list-disc [&_ul]:ps-5 [&_li+li]:mt-1.5 [&_li]:marker:text-primary",
  "[&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-muted [&_pre]:p-4 [&_code]:text-sm",
  "[&_table]:block [&_table]:overflow-x-auto [&_table]:text-sm [&_th]:bg-muted [&_:is(td,th)]:border-b [&_:is(td,th)]:border-border [&_:is(td,th)]:p-2.5",
].join(" ");

export function ArticleBody({ children }: { children: string }): ReactElement {
  return (
    <div className={typography}>
      <Suspense fallback={<Skeleton aria-label="正在加载正文" className="h-10 w-full" />}>
        <CommonMark>{children}</CommonMark>
      </Suspense>
    </div>
  );
}
