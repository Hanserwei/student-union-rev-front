import { CommonMark } from "@student-union/domain";
import type { ReactElement } from "react";

export function ArticleBody({ children }: { children: string }): ReactElement {
  return (
    <div className="min-w-0 space-y-3 wrap-anywhere text-[15px] leading-relaxed [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 [&_blockquote]:border-s-2 [&_blockquote]:border-border [&_blockquote]:ps-3 [&_h2]:font-semibold [&_h3]:font-semibold [&_img]:max-w-full [&_img]:rounded-lg [&_ol]:list-decimal [&_ol]:ps-5 [&_pre]:overflow-x-auto [&_table]:block [&_table]:overflow-x-auto [&_td]:border [&_td]:border-border [&_td]:p-1.5 [&_th]:border [&_th]:border-border [&_th]:p-1.5 [&_ul]:list-disc [&_ul]:ps-5">
      <CommonMark>{children}</CommonMark>
    </div>
  );
}
