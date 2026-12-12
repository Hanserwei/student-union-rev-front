import { Button } from "@student-union/ui";
import { Link } from "@tanstack/react-router";
import { FileQuestionMark } from "lucide-react";
import type { ReactElement } from "react";

export function RouteNotFound(): ReactElement {
  return (
    <section className="grid justify-items-center gap-4 rounded-2xl bg-surface-subtle px-4 py-8 text-center">
      <div className="flex items-center gap-2 text-sm tabular-nums text-muted-foreground">
        <FileQuestionMark aria-hidden size={20} />
        404
      </div>
      <h1 className="text-xl font-semibold tracking-tight md:text-2xl">页面不存在或已迁移</h1>
      <Button nativeButton={false} render={<Link to="/" />}>
        返回车库首页
      </Button>
    </section>
  );
}
