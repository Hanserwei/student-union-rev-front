import { Button } from "@student-union/ui";
import { Link } from "@tanstack/react-router";
import { FileQuestionMark } from "lucide-react";
import type { ReactElement } from "react";

export function RouteNotFound(): ReactElement {
  return (
    <section className="mx-auto mt-[14vh] max-w-md px-4">
      <div className="grid justify-items-start gap-4 rounded-xl border border-border bg-card p-5 sm:p-7">
        <p className="flex items-center gap-2 font-mono text-sm text-muted-foreground tabular-nums">
          <FileQuestionMark size={20} aria-hidden="true" />
          404
        </p>
        <h1 className="text-xl font-semibold tracking-tight">页面不存在或已迁移</h1>
        <Button nativeButton={false} render={<Link to="/" />}>
          返回控制台首页
        </Button>
      </div>
    </section>
  );
}
