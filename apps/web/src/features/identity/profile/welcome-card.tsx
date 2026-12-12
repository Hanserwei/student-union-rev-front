import { Link } from "@tanstack/react-router";
import { Sparkles, Star } from "lucide-react";
import type { ReactElement } from "react";
import { CardEngraving } from "./card-engraving";

const action =
  "inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-semibold motion-safe:transition-[scale,background-color] motion-safe:active:scale-[0.98]";

export function WelcomeCard(): ReactElement {
  return (
    <section className="relative isolate grid gap-5 overflow-hidden rounded-2xl bg-linear-to-br from-primary-soft via-surface-subtle to-warning-soft/75 p-5 sm:p-6">
      <div
        aria-hidden
        className="absolute -right-6 top-4 -z-10 h-20 w-32 rotate-12 max-[360px]:-right-10 max-[360px]:scale-80 sm:right-6 sm:top-8 rounded-lg bg-linear-to-br from-primary to-primary-soft-foreground text-primary-foreground shadow-float ring-1 ring-highlight"
      >
        <Star className="absolute left-3 top-3 size-5 fill-current" />
        <CardEngraving />
      </div>
      <div className="grid gap-2">
        <Sparkles aria-hidden className="mb-1 size-6 text-primary" />
        <h2 className="text-lg font-semibold tracking-tight sm:text-xl">欢迎来到会员中心</h2>
        <p className="max-w-60 text-sm leading-relaxed text-secondary-foreground sm:max-w-none">
          收藏喜欢的档案，查看会员实拍。
          <br />
          完成任务赚积分，参与积分竞拍。
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:flex sm:[&>a]:min-w-32">
        <Link
          to="/login"
          className={`${action} bg-primary text-primary-foreground shadow-card hover:brightness-95`}
        >
          登录
        </Link>
        <Link
          to="/register"
          className={`${action} bg-surface-elevated text-foreground hover:bg-accent`}
        >
          注册
        </Link>
      </div>
    </section>
  );
}
